import { App, LogLevel } from '@slack/bolt';
import { config } from '../config';
import { registerHandlers } from './handlers';

let app: App | null = null;

/**
 * Initialize and configure the Slack bot
 */
export function createSlackApp(): App {
  if (app) {
    return app;
  }

  app = new App({
    token: config.slack.botToken,
    signingSecret: config.slack.signingSecret,
    socketMode: true,
    appToken: config.slack.appToken,
    logLevel: process.env.NODE_ENV === 'production' ? LogLevel.INFO : LogLevel.DEBUG,
  });

  // Register all event handlers
  registerHandlers(app);

  // Error handling
  app.error(async (error) => {
    console.error('Slack app error:', error);
  });

  return app;
}

/**
 * Start the Slack bot
 */
export async function startSlackBot(): Promise<void> {
  const slackApp = createSlackApp();

  await slackApp.start();
  console.log('Slack bot is running in socket mode!');
  console.log(`Monitoring channel: ${config.slack.channelId}`);
}

/**
 * Stop the Slack bot
 */
export async function stopSlackBot(): Promise<void> {
  if (app) {
    await app.stop();
    app = null;
    console.log('Slack bot stopped');
  }
}

/**
 * Get the Slack app instance
 */
export function getSlackApp(): App | null {
  return app;
}
