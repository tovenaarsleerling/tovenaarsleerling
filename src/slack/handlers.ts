import { App, BlockAction, ButtonAction } from '@slack/bolt';
import { parseInstantlyNotification, isInstantlyNotification } from './messageParser';
import { generateReply } from '../ai/replyGenerator';
import { getCompanyVoice } from '../store/companyVoices';
import {
  createPendingReply,
  getPendingReply,
  updatePendingReply,
  removePendingReply,
} from '../store/pendingReplies';
import { instantlyClient } from '../instantly/client';
import { config } from '../config';
import { buildReplyCard, buildSuccessMessage, buildErrorMessage, buildEditModal } from './blocks';

export function registerHandlers(app: App): void {
  // Listen for messages in the configured channel
  app.message(async ({ message, client, logger }) => {
    try {
      // Only process messages in the configured channel
      if ('channel' in message && message.channel !== config.slack.channelId) {
        return;
      }

      // Skip messages from bots (including our own)
      if ('bot_id' in message || 'subtype' in message) {
        return;
      }

      const text = 'text' in message ? message.text || '' : '';

      // Check if this looks like an Instantly notification
      if (!isInstantlyNotification(text)) {
        return;
      }

      logger.info('Detected Instantly notification, processing...');

      // Parse the notification
      const emailNotification = parseInstantlyNotification(text);
      if (!emailNotification) {
        logger.warn('Could not parse Instantly notification');
        return;
      }

      logger.info(`Processing reply from ${emailNotification.leadEmail}`);

      // Get the appropriate company voice
      const companyVoice = getCompanyVoice(emailNotification.campaignName);

      // Generate AI reply
      const generatedReply = await generateReply(emailNotification, companyVoice);

      // Post the reply card with approve/edit buttons
      const result = await client.chat.postMessage({
        channel: message.channel,
        thread_ts: 'ts' in message ? message.ts : undefined,
        blocks: buildReplyCard(emailNotification, generatedReply),
        text: `Draft reply for ${emailNotification.leadEmail}`,
      });

      // Store the pending reply
      if (result.ts) {
        const pendingReply = createPendingReply(
          emailNotification,
          generatedReply,
          companyVoice,
          result.ts,
          message.channel
        );

        // Update the message with the pending reply ID in the button values
        await client.chat.update({
          channel: message.channel,
          ts: result.ts,
          blocks: buildReplyCard(emailNotification, generatedReply, pendingReply.id),
          text: `Draft reply for ${emailNotification.leadEmail}`,
        });
      }
    } catch (error) {
      logger.error('Error processing message:', error);
    }
  });

  // Handle "Approve & Send" button click
  app.action<BlockAction<ButtonAction>>('approve_reply', async ({ ack, body, client, logger }) => {
    await ack();

    try {
      const action = body.actions[0] as ButtonAction;
      const replyId = action.value;

      if (!replyId) {
        throw new Error('No reply ID found');
      }

      const pendingReply = getPendingReply(replyId);
      if (!pendingReply) {
        throw new Error('Pending reply not found');
      }

      // Send the email via Instantly
      const result = await instantlyClient.sendReply({
        to: pendingReply.originalEmail.leadEmail,
        subject: pendingReply.originalEmail.subject,
        body: pendingReply.generatedReply.body,
        replyToMessageId: pendingReply.originalEmail.messageId,
      });

      if (result.success) {
        // Update the Slack message to show success
        await client.chat.update({
          channel: body.channel?.id || pendingReply.slackChannelId,
          ts: pendingReply.slackMessageTs,
          blocks: buildSuccessMessage(
            pendingReply.originalEmail,
            pendingReply.generatedReply,
            body.user.id
          ),
          text: `Reply sent to ${pendingReply.originalEmail.leadEmail}`,
        });

        // Clean up
        removePendingReply(replyId);
      } else {
        throw new Error(result.error || 'Failed to send email');
      }
    } catch (error: any) {
      logger.error('Error approving reply:', error);

      // Post error message
      await client.chat.postEphemeral({
        channel: body.channel?.id || '',
        user: body.user.id,
        text: `Failed to send reply: ${error.message}`,
      });
    }
  });

  // Handle "Edit" button click
  app.action<BlockAction<ButtonAction>>('edit_reply', async ({ ack, body, client, logger }) => {
    await ack();

    try {
      const action = body.actions[0] as ButtonAction;
      const replyId = action.value;

      if (!replyId) {
        throw new Error('No reply ID found');
      }

      const pendingReply = getPendingReply(replyId);
      if (!pendingReply) {
        throw new Error('Pending reply not found');
      }

      // Open a modal for editing
      await client.views.open({
        trigger_id: body.trigger_id!,
        view: buildEditModal(replyId, pendingReply.generatedReply.body),
      });
    } catch (error: any) {
      logger.error('Error opening edit modal:', error);

      await client.chat.postEphemeral({
        channel: body.channel?.id || '',
        user: body.user.id,
        text: `Failed to open editor: ${error.message}`,
      });
    }
  });

  // Handle "Regenerate" button click
  app.action<BlockAction<ButtonAction>>('regenerate_reply', async ({ ack, body, client, logger }) => {
    await ack();

    try {
      const action = body.actions[0] as ButtonAction;
      const replyId = action.value;

      if (!replyId) {
        throw new Error('No reply ID found');
      }

      const pendingReply = getPendingReply(replyId);
      if (!pendingReply) {
        throw new Error('Pending reply not found');
      }

      // Show loading state
      await client.chat.postEphemeral({
        channel: body.channel?.id || pendingReply.slackChannelId,
        user: body.user.id,
        text: 'Regenerating reply...',
      });

      // Generate a new reply
      const newReply = await generateReply(pendingReply.originalEmail, pendingReply.companyVoice);

      // Update the pending reply
      updatePendingReply(replyId, { generatedReply: newReply });

      // Update the Slack message
      await client.chat.update({
        channel: body.channel?.id || pendingReply.slackChannelId,
        ts: pendingReply.slackMessageTs,
        blocks: buildReplyCard(pendingReply.originalEmail, newReply, replyId),
        text: `Draft reply for ${pendingReply.originalEmail.leadEmail}`,
      });
    } catch (error: any) {
      logger.error('Error regenerating reply:', error);

      await client.chat.postEphemeral({
        channel: body.channel?.id || '',
        user: body.user.id,
        text: `Failed to regenerate: ${error.message}`,
      });
    }
  });

  // Handle "Reject" button click
  app.action<BlockAction<ButtonAction>>('reject_reply', async ({ ack, body, client, logger }) => {
    await ack();

    try {
      const action = body.actions[0] as ButtonAction;
      const replyId = action.value;

      if (!replyId) {
        throw new Error('No reply ID found');
      }

      const pendingReply = getPendingReply(replyId);
      if (!pendingReply) {
        throw new Error('Pending reply not found');
      }

      // Update the message to show it was rejected
      await client.chat.update({
        channel: body.channel?.id || pendingReply.slackChannelId,
        ts: pendingReply.slackMessageTs,
        blocks: buildErrorMessage(
          pendingReply.originalEmail,
          'Reply rejected',
          body.user.id
        ),
        text: `Reply rejected for ${pendingReply.originalEmail.leadEmail}`,
      });

      // Clean up
      removePendingReply(replyId);
    } catch (error: any) {
      logger.error('Error rejecting reply:', error);
    }
  });

  // Handle edit modal submission
  app.view('edit_reply_modal', async ({ ack, body, view, client, logger }) => {
    await ack();

    try {
      const replyId = view.private_metadata;
      const editedText = view.state.values.reply_text.reply_input.value;

      if (!replyId || !editedText) {
        throw new Error('Missing reply ID or edited text');
      }

      const pendingReply = getPendingReply(replyId);
      if (!pendingReply) {
        throw new Error('Pending reply not found');
      }

      // Update the pending reply with edited text
      const updatedReply = updatePendingReply(replyId, {
        generatedReply: { ...pendingReply.generatedReply, body: editedText },
      });

      if (!updatedReply) {
        throw new Error('Failed to update reply');
      }

      // Update the Slack message
      await client.chat.update({
        channel: pendingReply.slackChannelId,
        ts: pendingReply.slackMessageTs,
        blocks: buildReplyCard(
          pendingReply.originalEmail,
          { body: editedText },
          replyId
        ),
        text: `Draft reply for ${pendingReply.originalEmail.leadEmail}`,
      });
    } catch (error: any) {
      logger.error('Error handling edit submission:', error);
    }
  });
}
