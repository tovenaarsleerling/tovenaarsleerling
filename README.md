# Email Outreach Reply Bot

A Slack bot that automatically generates AI-powered reply drafts for email outreach notifications from Instantly.ai. Review, edit, and send replies directly from Slack.

## Features

- **Automatic Detection**: Monitors your Slack channel for Instantly.ai email reply notifications
- **AI-Powered Replies**: Generates contextual reply drafts using Claude AI, matching your company's voice and style
- **Interactive Approval**: Review drafts with Approve, Edit, Regenerate, or Reject buttons
- **One-Click Sending**: Approved replies are sent automatically via Instantly.ai API
- **Customizable Voice**: Configure different writing styles for different campaigns/clients

## How It Works

```
Instantly.ai → Email Reply → Slack Notification
                                    ↓
                            Bot Detects Message
                                    ↓
                          AI Generates Reply Draft
                                    ↓
                      Bot Posts Draft with Buttons
                                    ↓
                   [Approve] [Edit] [Regenerate] [Reject]
                                    ↓
                          Reply Sent via Instantly
```

## Setup

### 1. Create a Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps) and create a new app
2. Choose "From scratch" and give it a name

#### Configure Bot Token Scopes
Under **OAuth & Permissions**, add these Bot Token Scopes:
- `channels:history` - Read messages in channels
- `chat:write` - Send messages
- `reactions:read` - Read reactions (optional)

#### Enable Socket Mode
1. Go to **Socket Mode** and enable it
2. Generate an App-Level Token with `connections:write` scope
3. Save this token as `SLACK_APP_TOKEN`

#### Enable Events
1. Go to **Event Subscriptions** and enable events
2. Subscribe to bot events:
   - `message.channels` - Messages in public channels

#### Install to Workspace
1. Go to **Install App** and install to your workspace
2. Copy the **Bot User OAuth Token** as `SLACK_BOT_TOKEN`
3. Copy the **Signing Secret** from Basic Information as `SLACK_SIGNING_SECRET`

### 2. Get Your API Keys

#### Anthropic API Key
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Create an API key
3. Save as `ANTHROPIC_API_KEY`

#### Instantly.ai API Key
1. Log into [instantly.ai](https://instantly.ai)
2. Go to Settings → Integrations → API
3. Generate an API key
4. Save as `INSTANTLY_API_KEY`

### 3. Configure the Bot

```bash
# Clone and install
cd email-outreach-reply-bot
npm install

# Configure environment
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Slack Configuration
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token

# Anthropic API
ANTHROPIC_API_KEY=sk-ant-your-api-key

# Instantly.ai
INSTANTLY_API_KEY=your-instantly-api-key

# Channel to monitor (get from Slack channel details)
SLACK_CHANNEL_ID=C0123456789

# Optional: Customize company voice
COMPANY_NAME=Your Company Name
COMPANY_TONE=Professional yet friendly
COMPANY_STYLE=Concise and value-focused
COMPANY_KEY_PHRASES=phrase1,phrase2,phrase3
COMPANY_SIGNATURE=Best regards,\nYour Name
```

### 4. Find Your Slack Channel ID

1. Open Slack and go to the channel where Instantly sends notifications
2. Click the channel name at the top
3. Scroll down to find the Channel ID (starts with C)

### 5. Run the Bot

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## Usage

1. **Receive Notification**: When someone replies to your Instantly outreach email, Instantly sends a notification to your Slack channel

2. **Review Draft**: The bot will automatically generate a reply draft and post it as a threaded message with action buttons

3. **Take Action**:
   - **Approve & Send**: Send the reply as-is
   - **Edit**: Open a modal to modify the reply text
   - **Regenerate**: Generate a new draft with the same context
   - **Reject**: Discard the draft and mark it as rejected

4. **Confirmation**: After sending, the message updates to show the sent status

## Customizing Company Voice

You can configure different voices for different campaigns by modifying `src/store/companyVoices.ts` or through environment variables:

```typescript
import { setCompanyVoice } from './store/companyVoices';

// Set voice for a specific campaign
setCompanyVoice('My Campaign Name', {
  companyName: 'Acme Corp',
  tone: 'Casual and friendly',
  style: 'Brief and punchy',
  keyPhrases: ['happy to help', 'let me know'],
  signatureStyle: 'Cheers,\n[Name]',
  additionalContext: 'We sell software to developers',
});
```

## Project Structure

```
src/
├── index.ts              # Entry point
├── config.ts             # Configuration management
├── types.ts              # TypeScript interfaces
├── ai/
│   └── replyGenerator.ts # AI reply generation with Claude
├── instantly/
│   └── client.ts         # Instantly.ai API client
├── slack/
│   ├── bot.ts            # Slack bot setup
│   ├── handlers.ts       # Event and action handlers
│   ├── blocks.ts         # Slack Block Kit UI builders
│   └── messageParser.ts  # Instantly notification parser
└── store/
    ├── companyVoices.ts  # Company voice configurations
    └── pendingReplies.ts # Pending reply state management
```

## Troubleshooting

### Bot not detecting messages
- Ensure the bot is invited to the channel (`/invite @botname`)
- Verify the `SLACK_CHANNEL_ID` is correct
- Check that Socket Mode is enabled

### Reply generation failing
- Verify your `ANTHROPIC_API_KEY` is valid
- Check the console logs for error details

### Emails not sending
- Verify your `INSTANTLY_API_KEY` is valid
- Ensure you have the correct permissions in Instantly

## License

MIT
