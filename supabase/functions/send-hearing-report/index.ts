// @ts-nocheck
// Sends verified members' non-diagnostic hearing screening summaries or detailed records
// via plain SMTP (e.g. Gmail SMTP on port 465) strictly to their own confirmed Supabase account email.
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6.9.16';
import { corsHeaders } from '../_shared/cors.ts';

declare const Deno: {
  env: { get: (key: string) => string | undefined };
  serve: (handler: (request: Request) => Promise<Response>) => void;
};

type ReportVariant = 'summary' | 'detailed';

interface MetricItem {
  label: string;
  value: string;
  detail: string;
}

interface InsightItem {
  title: string;
  detail: string;
}

interface ToneRowItem {
  frequency: string;
  right: string;
  left: string;
}

interface InfantRowItem {
  frequencyLabel: string;
  label: string;
}

interface DetailSections {
  isInfant: boolean;
  summaryText: string;
  combinedNote: string;
  interpretation: string;
  responseSummary: string;
  toneRows: ToneRowItem[];
  infantSoundRows: InfantRowItem[];
}

interface ValidatedPayload {
  variant: ReportVariant;
  emailConsent: true;
  idempotencyKey: string;
  participant: string;
  completedAt: string;
  recordScore: number | null;
  metrics: MetricItem[];
  insights: InsightItem[];
  followUp: string;
  disclaimer: string;
  details?: DetailSections;
}

const COOLDOWN_MS = 30_000;
const recentSends = new Map<string, number>();
const deliveredIdempotency = new Map<string, string>();

class RequestError extends Error {
  constructor(message: string, public status = 400, public code = 'request_failed') {
    super(message);
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(value: unknown, field: string, maxLen: number, required = true): string {
  if (typeof value !== 'string') {
    if (!required && (value === undefined || value === null)) return '';
    throw new RequestError(`${field} 형식이 올바르지 않습니다.`, 400, 'invalid_payload');
  }
  const trimmed = value.trim();
  if (required && !trimmed) {
    throw new RequestError(`${field} 항목이 비어 있습니다.`, 400, 'invalid_payload');
  }
  return trimmed.slice(0, maxLen);
}

function parseFromHeader(rawFrom: string): string {
  const trimmed = rawFrom.trim();
  if (!trimmed || trimmed.includes('\r') || trimmed.includes('\n')) {
    throw new RequestError(
      '서버의 발신 이메일 주소(SMTP_FROM_EMAIL) 설정을 확인해 주세요.',
      503,
      'email_service_not_configured',
    );
  }
  if (/^[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+$/.test(trimmed)) {
    return `OBLIGE AI <${trimmed}>`;
  }
  if (/^[^<>]+<[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+>$/.test(trimmed)) {
    return trimmed;
  }
  throw new RequestError(
    '서버의 발신 이메일 주소(SMTP_FROM_EMAIL) 형식이 올바르지 않습니다.',
    503,
    'email_service_not_configured',
  );
}

function validatePayload(raw: unknown): ValidatedPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new RequestError('요청 본문 형식을 확인해 주세요.', 400, 'invalid_payload');
  }
  const body = raw as Record<string, unknown>;
  if (body.emailConsent !== true) {
    throw new RequestError('이메일 결과 발송에 대한 별도 동의가 필요합니다.', 400, 'consent_required');
  }
  const variant: ReportVariant = body.variant === 'summary' || body.variant === 'detailed'
    ? body.variant
    : (() => { throw new RequestError('발송할 리포트 종류(요약 또는 상세)를 선택해 주세요.', 400, 'invalid_variant'); })();

  if (typeof body.idempotencyKey !== 'string' || !/^[a-zA-Z0-9_-]{8,128}$/.test(body.idempotencyKey)) {
    throw new RequestError('중복 발송 방지 식별자가 올바르지 않습니다.', 400, 'invalid_idempotency_key');
  }

  const participant = cleanText(body.participant, '참여자 구분', 120);
  const completedAt = cleanText(body.completedAt, '완료 일시', 120);
  const recordScore = body.recordScore === null
    ? null
    : (typeof body.recordScore === 'number' && Number.isFinite(body.recordScore) && body.recordScore >= 0 && body.recordScore <= 100
      ? Math.round(body.recordScore)
      : (() => { throw new RequestError('기록 점수 형식이 올바르지 않습니다.', 400, 'invalid_payload'); })());

  if (!Array.isArray(body.metrics) || body.metrics.length < 1 || body.metrics.length > 8) {
    throw new RequestError('기록 지표 항목이 올바르지 않습니다.', 400, 'invalid_payload');
  }
  const metrics: MetricItem[] = body.metrics.map((item) => {
    if (!item || typeof item !== 'object') throw new RequestError('기록 지표 형식이 올바르지 않습니다.', 400, 'invalid_payload');
    const rec = item as Record<string, unknown>;
    return {
      label: cleanText(rec.label, '지표명', 120),
      value: cleanText(rec.value, '지표 값', 120),
      detail: cleanText(rec.detail, '지표 설명', 300),
    };
  });

  if (!Array.isArray(body.insights) || body.insights.length < 1 || body.insights.length > 6) {
    throw new RequestError('인사이트 항목이 올바르지 않습니다.', 400, 'invalid_payload');
  }
  const insights: InsightItem[] = body.insights.map((item) => {
    if (!item || typeof item !== 'object') throw new RequestError('인사이트 형식이 올바르지 않습니다.', 400, 'invalid_payload');
    const rec = item as Record<string, unknown>;
    return {
      title: cleanText(rec.title, '인사이트 제목', 160),
      detail: cleanText(rec.detail, '인사이트 내용', 800),
    };
  });

  const followUp = cleanText(body.followUp, '후속 안내', 1000);
  const disclaimer = cleanText(body.disclaimer, '비진단 안내', 1000);

  let details: DetailSections | undefined;
  if (variant === 'detailed') {
    if (!body.details || typeof body.details !== 'object') {
      throw new RequestError('상세 리포트 데이터가 누락되었습니다.', 400, 'invalid_payload');
    }
    const d = body.details as Record<string, unknown>;
    const isInfant = d.isInfant === true;
    const toneRowsRaw = Array.isArray(d.toneRows) ? d.toneRows.slice(0, 16) : [];
    const infantRowsRaw = Array.isArray(d.infantSoundRows) ? d.infantSoundRows.slice(0, 16) : [];
    details = {
      isInfant,
      summaryText: cleanText(d.summaryText, '통합 요약', 600),
      combinedNote: cleanText(d.combinedNote, '기록 범위 설명', 1200),
      interpretation: cleanText(d.interpretation, '문진 해석 안내', 800),
      responseSummary: cleanText(d.responseSummary, '응답 요약', 600),
      toneRows: toneRowsRaw.map((row) => {
        const r = (row ?? {}) as Record<string, unknown>;
        return {
          frequency: cleanText(r.frequency, '주파수', 40),
          right: cleanText(r.right, '오른쪽 귀', 160),
          left: cleanText(r.left, '왼쪽 귀', 160),
        };
      }),
      infantSoundRows: infantRowsRaw.map((row) => {
        const r = (row ?? {}) as Record<string, unknown>;
        return {
          frequencyLabel: cleanText(r.frequencyLabel, '주파수', 40),
          label: cleanText(r.label, '관찰 결과', 160),
        };
      }),
    };
  }

  return {
    variant,
    emailConsent: true,
    idempotencyKey: body.idempotencyKey,
    participant,
    completedAt,
    recordScore,
    metrics,
    insights,
    followUp,
    disclaimer,
    details,
  };
}

function renderEmailHtml(payload: ValidatedPayload, recipientEmail: string): string {
  const isDetailed = payload.variant === 'detailed' && payload.details;
  const metricsHtml = payload.metrics
    .map(
      (m) => `
      <tr>
        <td style="padding:10px 12px;border:1px solid #e2d9f3;vertical-align:top;">
          <div style="font-size:12px;color:#5b4b7a;font-weight:700;">${escapeHtml(m.label)}</div>
          <div style="font-size:18px;color:#2e1065;font-weight:700;margin:4px 0;">${escapeHtml(m.value)}</div>
          <div style="font-size:12px;color:#475569;line-height:1.5;">${escapeHtml(m.detail)}</div>
        </td>
      </tr>`,
    )
    .join('');

  const insightsHtml = payload.insights
    .map(
      (ins, idx) => `
      <div style="padding:10px 0;border-bottom:1px solid #ece7f6;">
        <div style="font-size:14px;font-weight:700;color:#2e1065;margin-bottom:4px;">${idx + 1}. ${escapeHtml(ins.title)}</div>
        <div style="font-size:13px;color:#1e293b;line-height:1.6;">${escapeHtml(ins.detail).replace(/\n/g, '<br>')}</div>
      </div>`,
    )
    .join('');

  let detailHtml = '';
  if (isDetailed && payload.details) {
    const d = payload.details;
    const soundTable = d.isInfant
      ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;">
          <tr><th style="text-align:left;padding:8px;border:1px solid #e2d9f3;background:#f8f5ff;">주파수</th><th style="text-align:left;padding:8px;border:1px solid #e2d9f3;background:#f8f5ff;">보호자 실제 관찰</th></tr>
          ${d.infantSoundRows.map((r) => `<tr><td style="padding:8px;border:1px solid #e2d9f3;">${escapeHtml(r.frequencyLabel)}</td><td style="padding:8px;border:1px solid #e2d9f3;">${escapeHtml(r.label)}</td></tr>`).join('')}
        </table>`
      : `<table style="width:100%;border-collapse:collapse;margin-top:8px;">
          <tr><th style="text-align:left;padding:8px;border:1px solid #e2d9f3;background:#f8f5ff;">주파수</th><th style="text-align:left;padding:8px;border:1px solid #e2d9f3;background:#f8f5ff;">오른쪽 귀</th><th style="text-align:left;padding:8px;border:1px solid #e2d9f3;background:#f8f5ff;">왼쪽 귀</th></tr>
          ${d.toneRows.map((r) => `<tr><td style="padding:8px;border:1px solid #e2d9f3;">${escapeHtml(r.frequency)}</td><td style="padding:8px;border:1px solid #e2d9f3;">${escapeHtml(r.right)}</td><td style="padding:8px;border:1px solid #e2d9f3;">${escapeHtml(r.left)}</td></tr>`).join('')}
        </table>`;

    detailHtml = `
      <h2 style="font-size:16px;color:#2e1065;margin:22px 0 8px;">상세 기록 요약</h2>
      <p style="font-size:13px;line-height:1.6;color:#1e293b;margin:0 0 8px;">${escapeHtml(d.summaryText)}</p>
      <p style="font-size:13px;line-height:1.6;color:#334155;margin:0 0 8px;">${escapeHtml(d.responseSummary)}</p>
      <p style="font-size:12px;line-height:1.6;color:#475569;margin:0 0 8px;">${escapeHtml(d.combinedNote)}</p>
      <p style="font-size:12px;line-height:1.6;color:#475569;margin:0 0 12px;">${escapeHtml(d.interpretation)}</p>
      <h2 style="font-size:16px;color:#2e1065;margin:20px 0 8px;">주파수별 소리 응답</h2>
      ${soundTable}`;
  }

  return `<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:20px;background:#f7f5fc;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif;color:#1e293b;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2d9f3;border-radius:12px;padding:24px;">
    <div style="font-size:11px;letter-spacing:1.6px;color:#6d28d9;font-weight:700;">OBLIGE AI · PRIVATE HEARING JOURNAL</div>
    <h1 style="font-size:22px;color:#2e1065;margin:8px 0 4px;">${isDetailed ? '청력 테스트 상세 기록' : '청력 테스트 한 페이지 요약'}</h1>
    <p style="font-size:13px;color:#5b4b7a;margin:0 0 16px;">${escapeHtml(payload.participant)} · ${escapeHtml(payload.completedAt)}</p>

    <div style="background:#faf7ff;border:1px solid #ddd6fe;border-radius:8px;padding:12px 14px;font-size:12.5px;line-height:1.6;color:#3b0764;margin-bottom:18px;">
      <strong>비진단 안내:</strong> ${escapeHtml(payload.disclaimer)}
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      ${metricsHtml}
    </table>

    <h2 style="font-size:16px;color:#2e1065;margin:20px 0 8px;">핵심 인사이트</h2>
    ${insightsHtml}

    ${detailHtml}

    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px 14px;margin-top:20px;font-size:12.5px;line-height:1.6;color:#7c2d12;">
      <strong>다음 확인 및 안전 안내:</strong> ${escapeHtml(payload.followUp)}
    </div>

    <p style="margin-top:20px;padding-top:12px;border-top:1px solid #e2e8f0;font-size:11.5px;line-height:1.55;color:#64748b;">
      본 메일은 회원(${escapeHtml(recipientEmail)})의 별도 발송 동의에 따라 인증된 본인 계정 이메일로만 1회 발송되었습니다. 개인정보 보호를 위해 전체 PDF 원본·개별 자유 입력 텍스트는 앱 내 기기 저장 기능을 이용해 주세요.
    </p>
  </div>
</body>
</html>`;
}

function renderEmailText(payload: ValidatedPayload, recipientEmail: string): string {
  const lines = [
    `[OBLIGE AI] ${payload.variant === 'detailed' ? '청력 테스트 상세 기록' : '청력 테스트 한 페이지 요약'}`,
    `${payload.participant} · ${payload.completedAt}`,
    '',
    `[비진단 안내] ${payload.disclaimer}`,
    '',
    ...payload.metrics.map((m) => `- ${m.label}: ${m.value} (${m.detail})`),
    '',
    '[핵심 인사이트]',
    ...payload.insights.map((ins, i) => `${i + 1}. ${ins.title}: ${ins.detail}`),
  ];

  if (payload.variant === 'detailed' && payload.details) {
    const d = payload.details;
    lines.push('', '[상세 요약]', d.summaryText, d.responseSummary, d.combinedNote, d.interpretation, '', '[주파수별 응답]');
    if (d.isInfant) {
      lines.push(...d.infantSoundRows.map((r) => `- ${r.frequencyLabel}: ${r.label}`));
    } else {
      lines.push(...d.toneRows.map((r) => `- ${r.frequency}: 오른쪽 ${r.right} / 왼쪽 ${r.left}`));
    }
  }

  lines.push('', `[다음 안내] ${payload.followUp}`, '', `수신 확인: ${recipientEmail}`);
  return lines.join('\n');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'POST 요청만 지원합니다.', code: 'method_not_allowed' }, 405);

  try {
    const token = req.headers.get('Authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!token) throw new RequestError('로그인한 회원만 결과 이메일을 보낼 수 있습니다.', 401, 'auth_required');

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new RequestError('인증 서버 연결 설정이 완료되지 않았습니다.', 503, 'auth_not_configured');
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !authData.user) {
      throw new RequestError('로그인 세션을 확인할 수 없습니다. 다시 로그인해 주세요.', 401, 'session_invalid');
    }

    const user = authData.user;
    if (!user.email || !user.email_confirmed_at) {
      throw new RequestError('이메일 인증이 완료된 본인 계정에서만 결과 이메일을 받을 수 있습니다.', 403, 'email_unverified');
    }

    const rawText = await req.text();
    if (rawText.length > 60_000) {
      throw new RequestError('전송할 리포트 크기가 허용 한도를 초과했습니다.', 413, 'payload_too_large');
    }

    let parsedBody: Record<string, unknown>;
    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      throw new RequestError('요청 JSON 형식이 올바르지 않습니다.', 400, 'invalid_json');
    }

    if (typeof parsedBody.requestedEmail === 'string' && parsedBody.requestedEmail.trim()) {
      if (parsedBody.requestedEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
        throw new RequestError(
          '현재 로그인 계정의 인증된 이메일로만 결과를 받을 수 있습니다. 다른 이메일로는 발송되지 않습니다.',
          403,
          'email_mismatch',
        );
      }
    }

    const payload = validatePayload(parsedBody);

    const smtpHost = (Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com').trim();
    const smtpPort = Number((Deno.env.get('SMTP_PORT') ?? '465').trim());
    const smtpUser = (Deno.env.get('SMTP_USER') ?? '').trim();
    const smtpPass = (Deno.env.get('SMTP_PASS') ?? '').replace(/\s+/g, '');
    const smtpFromRaw = (Deno.env.get('SMTP_FROM_EMAIL') ?? '').trim() || `OBLIGE AI <${smtpUser}>`;

    if (!smtpHost || !Number.isInteger(smtpPort) || smtpPort <= 0 || !smtpUser || !smtpPass) {
      throw new RequestError(
        '서버의 SMTP 설정(SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS)이 아직 완료되지 않았습니다. .env에 입력 후 Supabase Secrets에 동기화해 주세요.',
        503,
        'email_service_not_configured',
      );
    }

    const fromHeader = parseFromHeader(smtpFromRaw);
    const idempotencySlot = `${user.id}:${payload.variant}:${payload.idempotencyKey}`;
    const existingId = deliveredIdempotency.get(idempotencySlot);
    if (existingId) {
      return jsonResponse({
        sent: true,
        deduplicated: true,
        id: existingId,
        recipient: user.email,
        variant: payload.variant,
      });
    }

    const rateKey = `${user.id}:${payload.variant}`;
    const lastSentAt = recentSends.get(rateKey) ?? 0;
    if (Date.now() - lastSentAt < COOLDOWN_MS) {
      throw new RequestError('잠시 후 다시 시도해 주세요. 짧은 시간 내 중복 발송을 제한합니다.', 429, 'rate_limited');
    }

    const subject = payload.variant === 'summary'
      ? '[OBLIGE AI] 청력 테스트 한 페이지 요약 결과'
      : '[OBLIGE AI] 청력 테스트 상세 응답 기록';

    // Port 465 uses implicit SMTPS (TLS on connect) to avoid STARTTLS upgrade issues in Deno.
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 12_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    const info = await transporter.sendMail({
      from: fromHeader,
      to: user.email,
      replyTo: smtpUser,
      subject,
      html: renderEmailHtml(payload, user.email),
      text: renderEmailText(payload, user.email),
    });

    recentSends.set(rateKey, Date.now());
    const messageId = typeof info?.messageId === 'string' ? info.messageId : `smtp-${Date.now()}`;
    deliveredIdempotency.set(idempotencySlot, messageId);

    return jsonResponse({
      sent: true,
      id: messageId,
      recipient: user.email,
      variant: payload.variant,
    });
  } catch (failure) {
    if (failure instanceof RequestError) {
      return jsonResponse({ error: failure.message, code: failure.code }, failure.status);
    }
    const responseCode = (failure as { responseCode?: number })?.responseCode;
    console.error('send-hearing-report SMTP failure', responseCode ?? (failure as Error)?.name ?? 'unknown');
    if (responseCode === 535 || responseCode === 534 || responseCode === 530) {
      return jsonResponse(
        {
          error: 'Gmail SMTP 인증에 실패했습니다. .env의 SMTP_USER와 Google 앱 비밀번호(SMTP_PASS)를 확인한 뒤 다시 동기화해 주세요.',
          code: 'smtp_auth_failed',
        },
        503,
      );
    }
    return jsonResponse(
      {
        error: '이메일 SMTP 서버에서 발송을 완료하지 못했습니다. 설정과 연결 상태를 확인하고 잠시 후 다시 시도해 주세요.',
        code: 'send_failed',
      },
      502,
    );
  }
});
