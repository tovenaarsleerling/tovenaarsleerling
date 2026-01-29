import { PendingReply, EmailReplyNotification, GeneratedReply, CompanyVoice } from '../types';
import { randomUUID } from 'crypto';

// In-memory store for pending replies awaiting approval
// In production, you'd want to persist this to a database
const pendingReplies: Map<string, PendingReply> = new Map();

/**
 * Create a new pending reply
 */
export function createPendingReply(
  originalEmail: EmailReplyNotification,
  generatedReply: GeneratedReply,
  companyVoice: CompanyVoice,
  slackMessageTs: string,
  slackChannelId: string
): PendingReply {
  const id = randomUUID();
  const pendingReply: PendingReply = {
    id,
    originalEmail,
    generatedReply,
    companyVoice,
    slackMessageTs,
    slackChannelId,
    createdAt: new Date(),
  };

  pendingReplies.set(id, pendingReply);
  return pendingReply;
}

/**
 * Get a pending reply by ID
 */
export function getPendingReply(id: string): PendingReply | undefined {
  return pendingReplies.get(id);
}

/**
 * Update a pending reply (e.g., after user edits)
 */
export function updatePendingReply(id: string, updates: Partial<Pick<PendingReply, 'generatedReply'>>): PendingReply | undefined {
  const existing = pendingReplies.get(id);
  if (!existing) {
    return undefined;
  }

  const updated = { ...existing, ...updates };
  pendingReplies.set(id, updated);
  return updated;
}

/**
 * Remove a pending reply (after it's sent or rejected)
 */
export function removePendingReply(id: string): boolean {
  return pendingReplies.delete(id);
}

/**
 * Get all pending replies
 */
export function getAllPendingReplies(): PendingReply[] {
  return Array.from(pendingReplies.values());
}

/**
 * Clean up old pending replies (e.g., older than 24 hours)
 */
export function cleanupOldReplies(maxAgeMs: number = 24 * 60 * 60 * 1000): number {
  const now = Date.now();
  let removed = 0;

  pendingReplies.forEach((reply, id) => {
    if (now - reply.createdAt.getTime() > maxAgeMs) {
      pendingReplies.delete(id);
      removed++;
    }
  });

  return removed;
}
