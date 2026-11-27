/**
 * Client service to request email verification code sending and periodic retest notifications
 * via the local Nodemailer Gmail endpoint
 */

import type { Language } from '../types';

export interface RetestReminderRequest {
  email: string;
  categories: Array<'1m' | '3m' | '6m'> | '1m' | '3m' | '6m' | 'all';
  participantName?: string;
  birthYear?: string | number;
  age?: number;
  hearingSummary?: {
    betterEarPta?: string | number;
    whoClassification?: string;
  };
  cognitiveSummary?: {
    miniCogScore?: string | number;
    status?: string;
  };
  dualRiskSummary?: {
    riskTier?: string;
  };
  language?: Language;
}

export interface RetestReminderResponse {
  success: boolean;
  count?: number;
  categories?: Array<'1m' | '3m' | '6m'>;
  sentList?: Array<{ category: '1m' | '3m' | '6m'; messageId?: string; sentAt: string }>;
  message?: string;
  error?: string;
  requiresConfig?: boolean;
}

export async function sendEmailViaNodemailer(
  email: string,
  code: string
): Promise<{ success: boolean; error?: string; requiresConfig?: boolean }> {
  try {
    const res = await fetch('/api/send-email-otp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: email.trim(), code: code.trim() }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return data;
    }

    const text = await res.text();
    if (res.status === 404 || text.includes('could not be found') || text.includes('Cannot POST') || text.includes('<html')) {
      return {
        success: false,
        requiresConfig: true,
        error: 'Email service endpoint is not configured on this host. You can use the test backup code below.',
      };
    }

    return {
      success: false,
      error: `Server responded with status ${res.status}: ${text.slice(0, 100)}`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error reaching mail endpoint';
    return { success: false, error: message };
  }
}

export async function sendRetestReminders(
  req: RetestReminderRequest
): Promise<RetestReminderResponse> {
  try {
    const res = await fetch('/api/send-retest-reminder', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: req.email.trim(),
        categories: req.categories,
        participantName: req.participantName || 'Participant',
        birthYear: req.birthYear,
        age: req.age,
        hearingSummary: req.hearingSummary,
        cognitiveSummary: req.cognitiveSummary,
        dualRiskSummary: req.dualRiskSummary,
        language: req.language || 'en',
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return data;
    }

    const text = await res.text();
    if (res.status === 404 || text.includes('could not be found') || text.includes('Cannot POST') || text.includes('<html')) {
      return {
        success: false,
        requiresConfig: true,
        error: 'Retest reminder service is not configured on this host. Retest was scheduled locally.',
      };
    }

    return {
      success: false,
      error: `Server responded with status ${res.status}: ${text.slice(0, 100)}`,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error reaching mail endpoint';
    return { success: false, error: message };
  }
}
