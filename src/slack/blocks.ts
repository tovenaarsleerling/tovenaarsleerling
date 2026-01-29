import { KnownBlock, ModalView } from '@slack/bolt';
import { EmailReplyNotification, GeneratedReply } from '../types';

/**
 * Build the reply card with approve/edit buttons
 */
export function buildReplyCard(
  email: EmailReplyNotification,
  reply: GeneratedReply,
  replyId?: string
): KnownBlock[] {
  const blocks: KnownBlock[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: 'AI-Generated Reply Draft',
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: `*To:*\n${email.leadName ? `${email.leadName} <${email.leadEmail}>` : email.leadEmail}`,
        },
        {
          type: 'mrkdwn',
          text: `*Subject:*\n${email.subject}`,
        },
      ],
    },
    {
      type: 'divider',
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*Original Message:*',
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `>${email.body.split('\n').join('\n>')}`.slice(0, 2900),
      },
    },
    {
      type: 'divider',
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: '*Draft Reply:*',
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: reply.body.slice(0, 2900),
      },
    },
    {
      type: 'divider',
    },
  ];

  // Add action buttons if we have a reply ID
  if (replyId) {
    blocks.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'Approve & Send',
            emoji: true,
          },
          style: 'primary',
          action_id: 'approve_reply',
          value: replyId,
        },
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'Edit',
            emoji: true,
          },
          action_id: 'edit_reply',
          value: replyId,
        },
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'Regenerate',
            emoji: true,
          },
          action_id: 'regenerate_reply',
          value: replyId,
        },
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'Reject',
            emoji: true,
          },
          style: 'danger',
          action_id: 'reject_reply',
          value: replyId,
        },
      ],
    });
  }

  return blocks;
}

/**
 * Build success message after email is sent
 */
export function buildSuccessMessage(
  email: EmailReplyNotification,
  reply: GeneratedReply,
  userId: string
): KnownBlock[] {
  return [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: 'Reply Sent Successfully',
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: `*To:*\n${email.leadEmail}`,
        },
        {
          type: 'mrkdwn',
          text: `*Sent by:*\n<@${userId}>`,
        },
      ],
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*Reply sent:*\n${reply.body.slice(0, 2900)}`,
      },
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Sent at ${new Date().toLocaleString()}`,
        },
      ],
    },
  ];
}

/**
 * Build error/rejection message
 */
export function buildErrorMessage(
  email: EmailReplyNotification,
  reason: string,
  userId: string
): KnownBlock[] {
  return [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: 'Reply Not Sent',
        emoji: true,
      },
    },
    {
      type: 'section',
      fields: [
        {
          type: 'mrkdwn',
          text: `*To:*\n${email.leadEmail}`,
        },
        {
          type: 'mrkdwn',
          text: `*Status:*\n${reason}`,
        },
      ],
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `Action by <@${userId}> at ${new Date().toLocaleString()}`,
        },
      ],
    },
  ];
}

/**
 * Build the edit modal
 */
export function buildEditModal(replyId: string, currentText: string): ModalView {
  return {
    type: 'modal',
    callback_id: 'edit_reply_modal',
    private_metadata: replyId,
    title: {
      type: 'plain_text',
      text: 'Edit Reply',
    },
    submit: {
      type: 'plain_text',
      text: 'Save',
    },
    close: {
      type: 'plain_text',
      text: 'Cancel',
    },
    blocks: [
      {
        type: 'input',
        block_id: 'reply_text',
        element: {
          type: 'plain_text_input',
          action_id: 'reply_input',
          multiline: true,
          initial_value: currentText,
        },
        label: {
          type: 'plain_text',
          text: 'Edit your reply',
        },
      },
    ],
  };
}
