import { EmailReplyNotification } from '../types';

/**
 * Parse Instantly.ai Slack notification to extract email details
 *
 * Instantly notifications typically contain:
 * - Lead name and email
 * - Campaign name
 * - Subject line
 * - Email body/snippet
 *
 * This parser handles various notification formats from Instantly
 */
export function parseInstantlyNotification(text: string): EmailReplyNotification | null {
  try {
    // Try to extract email address
    const emailMatch = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (!emailMatch) {
      console.log('No email address found in notification');
      return null;
    }

    const leadEmail = emailMatch[1];

    // Try to extract name (often appears before email or in "From:" field)
    let leadName: string | undefined;
    const namePatterns = [
      /(?:From|Reply from|New reply from)[:\s]+([^<\n]+?)(?:\s*<|\s*\n)/i,
      /(?:Lead|Contact)[:\s]+([^<\n]+?)(?:\s*<|\s*\n)/i,
      /^([A-Z][a-z]+ [A-Z][a-z]+)(?:\s|,)/m,
    ];

    for (const pattern of namePatterns) {
      const match = text.match(pattern);
      if (match) {
        leadName = match[1].trim();
        break;
      }
    }

    // Try to extract subject
    let subject = 'Re: Your email';
    const subjectPatterns = [
      /(?:Subject|RE|Re)[:\s]+(.+?)(?:\n|$)/i,
      /(?:Thread|Conversation)[:\s]+(.+?)(?:\n|$)/i,
    ];

    for (const pattern of subjectPatterns) {
      const match = text.match(pattern);
      if (match) {
        subject = match[1].trim();
        break;
      }
    }

    // Try to extract campaign name
    let campaignName: string | undefined;
    const campaignPatterns = [
      /(?:Campaign|Sequence)[:\s]+(.+?)(?:\n|$)/i,
      /\[([^\]]+)\]/,
    ];

    for (const pattern of campaignPatterns) {
      const match = text.match(pattern);
      if (match) {
        campaignName = match[1].trim();
        break;
      }
    }

    // Extract the email body - usually the main content after headers
    let body = extractEmailBody(text);

    // Try to extract message ID for threading
    let messageId: string | undefined;
    const messageIdMatch = text.match(/(?:Message ID|ID)[:\s]+([a-f0-9-]+)/i);
    if (messageIdMatch) {
      messageId = messageIdMatch[1];
    }

    return {
      leadEmail,
      leadName,
      subject,
      body,
      campaignName,
      messageId,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Failed to parse Instantly notification:', error);
    return null;
  }
}

/**
 * Extract the email body from notification text
 */
function extractEmailBody(text: string): string {
  // Common separators that indicate start of email content
  const bodySeparators = [
    /(?:Message|Content|Body|Reply)[:\s]*\n/i,
    /---+\n/,
    /\n\n/,
  ];

  let body = text;

  // Try to find where the body starts
  for (const separator of bodySeparators) {
    const match = text.match(separator);
    if (match && match.index !== undefined) {
      const afterSeparator = text.slice(match.index + match[0].length).trim();
      if (afterSeparator.length > 20) {
        body = afterSeparator;
        break;
      }
    }
  }

  // Clean up the body
  body = body
    .replace(/^(From|To|Subject|Date|Campaign|Sequence)[:\s].+$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // If body is still too long with metadata, take the last substantial paragraph
  if (body.length > 1000) {
    const paragraphs = body.split(/\n\n+/);
    const substantialParagraphs = paragraphs.filter(p => p.length > 50);
    if (substantialParagraphs.length > 0) {
      body = substantialParagraphs.slice(-2).join('\n\n');
    }
  }

  return body || 'No message content found';
}

/**
 * Check if a Slack message looks like an Instantly notification
 */
export function isInstantlyNotification(text: string, botId?: string): boolean {
  // Check for common Instantly notification patterns
  const instantlyPatterns = [
    /instantly/i,
    /new reply/i,
    /email reply/i,
    /campaign/i,
    /lead.*replied/i,
    /inbox/i,
  ];

  // Must contain an email address
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  if (!hasEmail) {
    return false;
  }

  // Check if it matches any Instantly patterns
  return instantlyPatterns.some(pattern => pattern.test(text));
}
