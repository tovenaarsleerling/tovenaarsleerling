import { config, validateConfig } from './config';
import { startSlackBot, stopSlackBot } from './slack/bot';
import { cleanupOldReplies } from './store/pendingReplies';
import { setDefaultVoice } from './store/companyVoices';

// Cleanup interval (every hour)
const CLEANUP_INTERVAL = 60 * 60 * 1000;

async function main(): Promise<void> {
  console.log('Email Outreach Reply Bot starting...');

  // Validate configuration
  try {
    validateConfig();
  } catch (error: any) {
    console.error('Configuration error:', error.message);
    console.error('\nPlease copy .env.example to .env and fill in your credentials.');
    process.exit(1);
  }

  // Set up default company voice (you can customize this)
  setDefaultVoice({
    companyName: process.env.COMPANY_NAME || 'Our Company',
    tone: process.env.COMPANY_TONE || 'Professional yet friendly, approachable but not overly casual',
    style: process.env.COMPANY_STYLE || 'Concise, value-focused, with clear calls to action',
    keyPhrases: process.env.COMPANY_KEY_PHRASES?.split(',').map(s => s.trim()) || [],
    signatureStyle: process.env.COMPANY_SIGNATURE || 'Best regards,\n[Your Name]',
    additionalContext: process.env.COMPANY_CONTEXT || '',
  });

  // Start the Slack bot
  await startSlackBot();

  // Set up periodic cleanup of old pending replies
  const cleanupInterval = setInterval(() => {
    const removed = cleanupOldReplies();
    if (removed > 0) {
      console.log(`Cleaned up ${removed} old pending replies`);
    }
  }, CLEANUP_INTERVAL);

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\nReceived ${signal}, shutting down gracefully...`);
    clearInterval(cleanupInterval);
    await stopSlackBot();
    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  console.log('\nBot is ready! Listening for Instantly notifications in Slack...');
  console.log('Press Ctrl+C to stop.\n');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
