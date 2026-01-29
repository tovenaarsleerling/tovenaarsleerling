import Anthropic from 'anthropic';
import { config } from '../config';
import { EmailReplyNotification, CompanyVoice, GeneratedReply } from '../types';

const anthropic = new Anthropic({
  apiKey: config.anthropic.apiKey,
});

export async function generateReply(
  email: EmailReplyNotification,
  companyVoice: CompanyVoice
): Promise<GeneratedReply> {
  const systemPrompt = buildSystemPrompt(companyVoice);
  const userPrompt = buildUserPrompt(email);

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userPrompt,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type');
    }

    return parseReplyResponse(content.text);
  } catch (error: any) {
    console.error('Failed to generate reply:', error.message);
    throw error;
  }
}

function buildSystemPrompt(voice: CompanyVoice): string {
  let prompt = `You are an expert email copywriter for ${voice.companyName}. Your job is to write professional, engaging email replies that move conversations forward.

COMPANY VOICE & STYLE:
- Tone: ${voice.tone}
- Style: ${voice.style}`;

  if (voice.keyPhrases && voice.keyPhrases.length > 0) {
    prompt += `\n- Key phrases to incorporate when appropriate: ${voice.keyPhrases.join(', ')}`;
  }

  if (voice.signatureStyle) {
    prompt += `\n- Signature style: ${voice.signatureStyle}`;
  }

  if (voice.additionalContext) {
    prompt += `\n- Additional context: ${voice.additionalContext}`;
  }

  prompt += `

GUIDELINES:
1. Keep replies concise but warm and engaging
2. Address any questions or concerns raised in the email
3. Always include a clear next step or call to action
4. Match the formality level of the incoming email
5. Be helpful and solution-oriented
6. Never be pushy or aggressive
7. Personalize based on context from the email

OUTPUT FORMAT:
Respond with ONLY the email body text. Do not include subject lines, greetings like "Subject:" or any meta-commentary. Just the email content ready to send.`;

  return prompt;
}

function buildUserPrompt(email: EmailReplyNotification): string {
  let prompt = `Please write a reply to this email:

FROM: ${email.leadName ? `${email.leadName} <${email.leadEmail}>` : email.leadEmail}
SUBJECT: ${email.subject}

EMAIL CONTENT:
${email.body}`;

  if (email.campaignName) {
    prompt += `\n\nCONTEXT: This is a reply to our "${email.campaignName}" outreach campaign.`;
  }

  return prompt;
}

function parseReplyResponse(text: string): GeneratedReply {
  // Clean up any potential formatting issues
  const body = text
    .trim()
    .replace(/^(Subject|RE|Re):.*\n/i, '') // Remove any subject line if included
    .trim();

  return {
    body,
  };
}

// Default company voice configuration - users can customize this
export function getDefaultCompanyVoice(): CompanyVoice {
  return {
    companyName: 'Our Company',
    tone: 'Professional yet friendly, approachable but not overly casual',
    style: 'Concise, value-focused, with clear calls to action',
    keyPhrases: [],
    signatureStyle: 'Best regards,\n[Name]',
    additionalContext: '',
  };
}
