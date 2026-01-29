import dotenv from 'dotenv';

dotenv.config();

export const config = {
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
    appToken: process.env.SLACK_APP_TOKEN!,
    channelId: process.env.SLACK_CHANNEL_ID!,
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY!,
  },
  instantly: {
    apiKey: process.env.INSTANTLY_API_KEY!,
  },
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
  },
};

export function validateConfig(): void {
  const required = [
    ['SLACK_BOT_TOKEN', config.slack.botToken],
    ['SLACK_SIGNING_SECRET', config.slack.signingSecret],
    ['SLACK_APP_TOKEN', config.slack.appToken],
    ['ANTHROPIC_API_KEY', config.anthropic.apiKey],
    ['INSTANTLY_API_KEY', config.instantly.apiKey],
  ];

  const missing = required.filter(([, value]) => !value).map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
