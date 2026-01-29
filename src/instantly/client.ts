import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { InstantlyEmail } from '../types';

export class InstantlyClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: 'https://api.instantly.ai/api/v1',
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Send a reply to an email thread
   */
  async sendReply(email: InstantlyEmail): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const response = await this.client.post('/unibox/emails/reply', {
        api_key: config.instantly.apiKey,
        reply_to_uuid: email.replyToMessageId,
        to: email.to,
        subject: email.subject,
        body: email.body,
      });

      return {
        success: true,
        messageId: response.data.id,
      };
    } catch (error: any) {
      console.error('Failed to send email via Instantly:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.message || error.message,
      };
    }
  }

  /**
   * Get campaign details
   */
  async getCampaigns(): Promise<any[]> {
    try {
      const response = await this.client.get('/campaign/list', {
        params: { api_key: config.instantly.apiKey },
      });
      return response.data;
    } catch (error: any) {
      console.error('Failed to fetch campaigns:', error.response?.data || error.message);
      return [];
    }
  }

  /**
   * Get unibox emails (inbox)
   */
  async getUniboxEmails(limit: number = 20): Promise<any[]> {
    try {
      const response = await this.client.get('/unibox/emails', {
        params: {
          api_key: config.instantly.apiKey,
          limit,
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('Failed to fetch unibox emails:', error.response?.data || error.message);
      return [];
    }
  }

  /**
   * Get lead information by email
   */
  async getLead(email: string, campaignId?: string): Promise<any | null> {
    try {
      const params: any = {
        api_key: config.instantly.apiKey,
        email,
      };
      if (campaignId) {
        params.campaign_id = campaignId;
      }

      const response = await this.client.get('/lead/get', { params });
      return response.data;
    } catch (error: any) {
      console.error('Failed to fetch lead:', error.response?.data || error.message);
      return null;
    }
  }
}

export const instantlyClient = new InstantlyClient();
