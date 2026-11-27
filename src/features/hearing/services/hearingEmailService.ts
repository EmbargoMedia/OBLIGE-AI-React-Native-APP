import { FunctionsHttpError } from '@supabase/supabase-js';
import { getErrorMessage, getSupabaseClient } from '@/core/supabase/supabaseClient';
import { hearingDisclaimer, type HearingResult } from '@/features/hearing/constants/hearingTest';
import type { HearingReportVariant } from '@/features/hearing/constants/hearingSummaryReport';
import { evaluateHearingRecord } from '@/features/hearing/services/hearingEvaluationService';
import { getHearingSummaryReportData } from '@/features/hearing/services/hearingSummaryReportService';

export interface HearingReportEmailPayload {
  variant: HearingReportVariant;
  emailConsent: boolean;
  idempotencyKey: string;
  requestedEmail: string;
  participant: string;
  completedAt: string;
  recordScore: number | null;
  metrics: { label: string; value: string; detail: string }[];
  insights: { title: string; detail: string }[];
  followUp: string;
  disclaimer: string;
  details?: {
    isInfant: boolean;
    summaryText: string;
    combinedNote: string;
    interpretation: string;
    responseSummary: string;
    toneRows: { frequency: string; right: string; left: string }[];
    infantSoundRows: { frequencyLabel: string; label: string }[];
  };
}

export interface HearingReportEmailReceipt {
  sent: boolean;
  recipient: string;
  variant: HearingReportVariant;
  id?: string;
}

export interface HearingEmailEligibilityInput {
  signedIn: boolean;
  verified: boolean;
  matchesAccount: boolean;
  emailConsent: boolean;
  busy: boolean;
  alreadySent: boolean;
  cooldown: number;
}

function stableHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(36)}${h2.toString(36)}`;
}

export function createHearingEmailIdempotencyKey(result: HearingResult, variant: HearingReportVariant): string {
  const fingerprint = JSON.stringify({
    completedAt: result.completedAt,
    participant: result.profile.participant,
    tones: result.tones.length,
    infantSounds: result.infantSounds?.length ?? 0,
    answers: Object.keys(result.answers).length,
    variant,
  });
  return `hr-${variant}-${stableHash(fingerprint)}`;
}

export function canSendHearingReportEmail(state: HearingEmailEligibilityInput): boolean {
  return Boolean(
    state.signedIn &&
    state.verified &&
    state.matchesAccount &&
    state.emailConsent &&
    !state.busy &&
    !state.alreadySent &&
    state.cooldown <= 0,
  );
}

export function buildHearingEmailPayload(
  result: HearingResult,
  variant: HearingReportVariant,
  emailConsent: boolean,
  idempotencyKey: string,
  requestedEmail?: string,
): HearingReportEmailPayload {
  if (emailConsent !== true) {
    throw new Error('이메일 결과 발송에 대한 별도 동의가 필요합니다.');
  }
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(idempotencyKey)) {
    throw new Error('중복 발송 방지 식별자가 올바르지 않습니다.');
  }

  const summary = getHearingSummaryReportData(result);
  const basePayload: HearingReportEmailPayload = {
    variant,
    emailConsent: true,
    idempotencyKey,
    requestedEmail: (requestedEmail ?? result.profile.email).trim(),
    participant: summary.participant,
    completedAt: summary.completedAt,
    recordScore: summary.recordScore,
    metrics: summary.metrics,
    insights: summary.insights,
    followUp: summary.followUp,
    disclaimer: hearingDisclaimer,
  };

  if (variant === 'summary') {
    return basePayload;
  }

  const evaluation = evaluateHearingRecord(result);
  const responseSummary = evaluation.isInfant
    ? `보호자 관찰 ${evaluation.metrics.observed}개 · 미관찰 ${evaluation.metrics.notObserved}개 · 판단 어려움 ${evaluation.metrics.uncertain}개`
    : `소리 들림 응답 비율 ${evaluation.metrics.heard?.percentage === null || evaluation.metrics.heard?.percentage === undefined ? '미산정' : `${evaluation.metrics.heard.percentage}%`} (${evaluation.metrics.heard?.count ?? 0}/${evaluation.metrics.sound.count}개 완료 항목) · 문진 불편 ${evaluation.metrics.difficultyCount}/${evaluation.metrics.difficultyQuestionTotal}개`;

  return {
    ...basePayload,
    details: {
      isInfant: evaluation.isInfant,
      summaryText: evaluation.summary,
      combinedNote: evaluation.combinedNote,
      interpretation: evaluation.interpretation,
      responseSummary,
      toneRows: evaluation.isInfant ? [] : evaluation.rows.map(({ frequency, right, left }) => ({ frequency, right, left })),
      infantSoundRows: evaluation.isInfant
        ? evaluation.infantSoundRows.map(({ frequencyLabel, label }) => ({ frequencyLabel, label }))
        : [],
    },
  };
}

export class HearingEmailServiceError extends Error {
  constructor(message: string, public code = 'email_send_failed') {
    super(message);
  }
}

export async function sendHearingReportEmail(
  userId: string,
  result: HearingResult,
  variant: HearingReportVariant,
  emailConsent: boolean,
  idempotencyKey: string,
): Promise<HearingReportEmailReceipt> {
  if (!userId) {
    throw new HearingEmailServiceError('로그인한 회원만 결과 이메일을 보낼 수 있습니다.', 'auth_required');
  }
  if (emailConsent !== true) {
    throw new HearingEmailServiceError('이메일 결과 발송에 대한 별도 동의가 필요합니다.', 'consent_required');
  }

  const client = getSupabaseClient();
  const [{ data: userData, error: userError }, { data: sessionData, error: sessionError }] = await Promise.all([
    client.auth.getUser(),
    client.auth.getSession(),
  ]);

  if (userError) throw userError;
  if (sessionError) throw sessionError;

  const authUser = userData.user;
  if (!authUser || authUser.id !== userId) {
    throw new HearingEmailServiceError('현재 로그인한 본인 계정에서만 결과 이메일을 발송할 수 있습니다.', 'auth_mismatch');
  }
  if (!authUser.email || !authUser.email_confirmed_at) {
    throw new HearingEmailServiceError('이메일 인증을 완료한 계정 이메일로만 결과를 받을 수 있습니다.', 'email_unverified');
  }
  if (result.profile.email.trim().toLowerCase() !== authUser.email.toLowerCase()) {
    throw new HearingEmailServiceError(
      '기본정보에 입력한 이메일과 로그인 계정의 이메일이 일치할 때만 발송할 수 있습니다.',
      'email_mismatch',
    );
  }

  const payload = buildHearingEmailPayload(result, variant, emailConsent, idempotencyKey, authUser.email);
  const accessToken = sessionData.session?.access_token;
  const { data, error } = await client.functions.invoke('send-hearing-report', {
    body: payload,
    ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
  });

  if (error) {
    let message = getErrorMessage(error);
    let code = 'email_send_failed';
    if (error instanceof FunctionsHttpError) {
      try {
        const text = await error.context.text();
        try {
          const parsed = JSON.parse(text);
          if (typeof parsed?.error === 'string' && parsed.error.trim()) message = parsed.error.trim();
          if (typeof parsed?.code === 'string' && parsed.code.trim()) code = parsed.code.trim();
        } catch {
          if (text.trim()) message = text.trim();
        }
      } catch {
        // Keep original Supabase Functions message when response body cannot be read.
      }
    }
    throw new HearingEmailServiceError(message, code);
  }

  if (!data?.sent || typeof data?.recipient !== 'string') {
    throw new HearingEmailServiceError('이메일 발송 결과를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.', 'invalid_response');
  }

  return {
    sent: true,
    recipient: data.recipient,
    variant: data.variant === 'detailed' ? 'detailed' : 'summary',
    id: typeof data.id === 'string' ? data.id : undefined,
  };
}
