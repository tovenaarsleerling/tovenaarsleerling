export interface EmailReplyNotification {
  campaignName?: string;
  leadEmail: string;
  leadName?: string;
  subject: string;
  body: string;
  timestamp: string;
  threadId?: string;
  messageId?: string;
}

export interface CompanyVoice {
  companyName: string;
  tone: string;
  style: string;
  keyPhrases?: string[];
  signatureStyle?: string;
  additionalContext?: string;
}

export interface GeneratedReply {
  subject?: string;
  body: string;
  reasoning?: string;
}

export interface PendingReply {
  id: string;
  originalEmail: EmailReplyNotification;
  generatedReply: GeneratedReply;
  companyVoice: CompanyVoice;
  slackMessageTs: string;
  slackChannelId: string;
  createdAt: Date;
}

export interface InstantlyEmail {
  to: string;
  subject: string;
  body: string;
  replyToMessageId?: string;
}
