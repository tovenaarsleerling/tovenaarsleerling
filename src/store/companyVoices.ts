import { CompanyVoice } from '../types';
import { getDefaultCompanyVoice } from '../ai/replyGenerator';

// In-memory store for company voices
// In production, you'd want to persist this to a database
const voiceStore: Map<string, CompanyVoice> = new Map();

// Default voice used when no specific voice is configured
let defaultVoice: CompanyVoice = getDefaultCompanyVoice();

/**
 * Get voice configuration for a specific campaign or client
 */
export function getCompanyVoice(campaignName?: string): CompanyVoice {
  if (campaignName && voiceStore.has(campaignName)) {
    return voiceStore.get(campaignName)!;
  }
  return defaultVoice;
}

/**
 * Set voice configuration for a specific campaign or client
 */
export function setCompanyVoice(campaignName: string, voice: CompanyVoice): void {
  voiceStore.set(campaignName, voice);
}

/**
 * Update the default voice configuration
 */
export function setDefaultVoice(voice: CompanyVoice): void {
  defaultVoice = voice;
}

/**
 * List all configured voices
 */
export function listVoices(): { default: CompanyVoice; campaigns: Record<string, CompanyVoice> } {
  const campaigns: Record<string, CompanyVoice> = {};
  voiceStore.forEach((voice, campaign) => {
    campaigns[campaign] = voice;
  });
  return { default: defaultVoice, campaigns };
}

/**
 * Remove a campaign-specific voice configuration
 */
export function removeCompanyVoice(campaignName: string): boolean {
  return voiceStore.delete(campaignName);
}
