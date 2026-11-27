import type { IncomingMessage, ServerResponse } from 'http';
import nodemailer from 'nodemailer';

async function parseBody(req: IncomingMessage & { body?: any }): Promise<any> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }, status: number, data: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(data);
  }
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

export default async function handler(
  req: IncomingMessage & { body?: any },
  res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }
) {
  // Handle CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const parsed = await parseBody(req);
    const {
      email,
      categories,
      participantName = 'Participant',
      birthYear = '',
      age = '',
      hearingSummary = {},
      cognitiveSummary = {},
      dualRiskSummary = {},
      language = 'en',
    } = parsed;

    if (!email) {
      return sendJson(res, 400, { success: false, error: 'Email is required' });
    }

    const targetCategories: Array<'1m' | '3m' | '6m'> = Array.isArray(categories)
      ? categories.filter((c: string): c is '1m' | '3m' | '6m' => ['1m', '3m', '6m'].includes(c))
      : categories === 'all'
      ? ['1m', '3m', '6m']
      : ['1m', '3m', '6m'].includes(categories)
      ? [categories as '1m' | '3m' | '6m']
      : ['3m'];

    const gmailUser = (process.env.GMAIL_USER || process.env.VITE_GMAIL_USER || '').trim();
    const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.VITE_GMAIL_APP_PASSWORD || '').trim();

    if (!gmailUser || !gmailPass || gmailUser.includes('your-email')) {
      return sendJson(res, 200, {
        success: false,
        requiresConfig: true,
        error: 'GMAIL_USER or GMAIL_APP_PASSWORD not configured in environment variables',
      });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailPass,
      },
    });

    const categoryConfigs: Record<
      '1m' | '3m' | '6m',
      {
        days: number;
        badgeEn: string;
        badgeKo: string;
        color: string;
        bgColor: string;
        borderColor: string;
        titleEn: string;
        titleKo: string;
        directiveEn: string;
        directiveKo: string;
        guidanceEn: string[];
        guidanceKo: string[];
      }
    > = {
      '1m': {
        days: 30,
        badgeEn: '1-Month Intensive Retest Protocol',
        badgeKo: '1개월 집중 재검사 프로토콜',
        color: '#d97706',
        bgColor: '#fffbeb',
        borderColor: '#fde68a',
        titleEn: '1-Month Clinical Retest Reminder: Hearing & Cognitive Re-evaluation',
        titleKo: '1개월 정기 재검사 알림: 청각 및 인지 기능 집중 추적 평가',
        directiveEn: 'High-attention short-term screening interval recommended to verify hearing threshold stability and cognitive working memory resilience.',
        directiveKo: '단기 청각 역치 변동성 및 인지 작업 기억 안정성을 면밀히 확인하기 위한 1개월 집중 재검사 주기입니다.',
        guidanceEn: [
          'Practice acoustic hygiene: Limit exposure to sounds above 80 dBA and apply the 60-60 rule (max 60% volume for max 60 min).',
          'Stimulate working memory with daily recall drills and geometric pattern exercises.',
          'If you notice sudden unilateral hearing loss or acute tinnitus, seek immediate ENT audiometric evaluation.',
        ],
        guidanceKo: [
          '청각 음향 위생 실천: 80 dBA 이상 고소음 노출을 제한하고 60-60 법칙(최대 볼륨 60%, 하루 60분 이내)을 준수하세요.',
          '일일 단어 회상 및 도형 추론 과제를 통해 작업 기억 및 뇌 인지 기능을 지속적으로 자극하세요.',
          '돌발성 난청 의심 증상이나 급성 이명이 느껴지면 지체 없이 이비인후과 전문의 정밀 검사를 받으세요.',
        ],
      },
      '3m': {
        days: 90,
        badgeEn: '3-Month Standard Clinical Protocol',
        badgeKo: '3개월 표준 임상 재검사 프로토콜',
        color: '#7e22ce',
        bgColor: '#fbf7ff',
        borderColor: '#e9d5ff',
        titleEn: '3-Month Periodic Re-examination Reminder: Progress & Monitoring',
        titleKo: '3개월 정기 재검사 알림: 청각 및 인지 진행 경과 점검',
        directiveEn: 'Standard clinical quarterly interval to evaluate hearing aid adaptation, speech comprehension in noise, and Mini-Cog stability.',
        directiveKo: '보청기 적응도, 소음 환경 어음 변별력, Mini-Cog 인지 선별 안정성을 종합 평가하는 3개월 정기 점검 주기입니다.',
        guidanceEn: [
          'Review hearing clarity during family dinners and social gatherings; note any difficulty understanding speech in noise.',
          'Maintain aerobic cardiovascular exercises (brisk walking 30 min/day) to sustain microvascular cochlear and brain perfusion.',
          'Re-assess Pure-Tone Average (PTA4) to ensure thresholds remain within safe clinical boundaries.',
        ],
        guidanceKo: [
          '가족 식사 및 사회적 모임 시 대화 선명도를 관찰하고, 소음 속 말소리 구분 난이도를 점검하세요.',
          '하루 30분 유산소 걷기 운동을 지속하여 달팽이관 및 해마 부위 미세혈류 순환을 촉진하세요.',
          '순음청력평가(PTA4)를 재실시하여 청력 역치가 안전 기준선 내에 안정적으로 유지되는지 확인하세요.',
        ],
      },
      '6m': {
        days: 180,
        badgeEn: '6-Month Longitudinal Maintenance Protocol',
        badgeKo: '6개월 장기 추적 모니터링 프로토콜',
        color: '#0284c7',
        bgColor: '#f0f9ff',
        borderColor: '#bae6fd',
        titleEn: '6-Month Comprehensive Longitudinal Check: Hearing & Cognitive Health',
        titleKo: '6개월 종합 건강 재검진 알림: 청각 및 인지 기능 장기 추적 모니터링',
        directiveEn: 'Semi-annual longitudinal health tracking to benchmark against age-related hearing decline curves (< 5 dB annual drift threshold).',
        directiveKo: '연령 관련 청력 저하(연간 5 dB 이내 유지) 및 장기적 인지 활성도를 종합 점검하는 6개월 종합 모니터링 주기입니다.',
        guidanceEn: [
          'Benchmark current hearing status against your baseline to detect subtle early presbycusis progression.',
          'Incorporate antioxidant-rich Mediterranean/MIND nutrition (leafy greens, omega-3 fatty acids, berries).',
          'Schedule an annual clinical audiometry and cognitive consultation with an accredited ENT institution.',
        ],
        guidanceKo: [
          '초기 기준선 결과와 비교하여 연령대별 초기 노인성 난청 진행 여부를 정밀 분석하세요.',
          '항산화 영양소가 풍부한 지중해식/MIND 식단(녹황색 채소, 오메가-3, 베리류)을 일상화하세요.',
          '정기적인 전문 이비인후과 및 인지건강센터 내원 상담 일정을 함께 점검하세요.',
        ],
      },
    };

    const appUrl = (process.env.APP_URL || 'https://obligesmart.imweb.me').trim();
    const sentList: Array<{ category: '1m' | '3m' | '6m'; messageId?: string; sentAt: string }> = [];

    for (const category of targetCategories) {
      const cfg = categoryConfigs[category];
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + cfg.days);
      const dueDateStr = dueDate.toISOString().slice(0, 10);

      const isKo = language === 'ko';
      const subject = isKo
        ? `[OBLIGE AI] ${cfg.badgeKo}: ${participantName}님의 청각·인지 웰니스 정기 재검사 안내`
        : `[OBLIGE AI] ${cfg.badgeEn}: Retest Due for ${participantName}`;

      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 20px; background-color: #ffffff; color: #1e293b;">
          
          <!-- Top Bar -->
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f8fafc; padding-bottom: 16px; margin-bottom: 20px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-weight: 900; font-size: 20px; color: #7e22ce; letter-spacing: -0.5px;">OBLIGE AI</span>
              <span style="font-size: 11px; background: ${cfg.bgColor}; color: ${cfg.color}; padding: 3px 10px; border-radius: 9999px; font-weight: 800; border: 1px solid ${cfg.borderColor};">
                ${isKo ? cfg.badgeKo : cfg.badgeEn}
              </span>
            </div>
            <span style="font-size: 11px; color: #64748b; font-weight: 700;">${isKo ? '정기 재검사 통지' : 'Periodic Retest Notice'}</span>
          </div>

          <!-- Header Title -->
          <h2 style="color: #0f172a; font-size: 20px; font-weight: 900; line-height: 1.35; margin-bottom: 8px;">
            ${isKo ? cfg.titleKo : cfg.titleEn}
          </h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
            ${isKo ? `안녕하세요, <strong>${participantName}</strong>님. OBLIGE AI 임상 프로토콜에 따라 설정된 정기 재검사 안내입니다.` : `Dear <strong>${participantName}</strong>, this is your scheduled clinical retest notification according to the OBLIGE AI enterprise monitoring protocol.`}
          </p>

          <!-- Due Date Banner -->
          <div style="background-color: ${cfg.bgColor}; border: 1px solid ${cfg.borderColor}; border-radius: 14px; padding: 16px 20px; margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between;">
            <div>
              <span style="font-size: 11px; font-weight: 800; color: ${cfg.color}; text-transform: uppercase; letter-spacing: 0.5px; display: block;">
                ${isKo ? '권장 재검사 도래일' : 'Recommended Retest Due Date'}
              </span>
              <span style="font-size: 20px; font-weight: 900; color: #0f172a;">
                ${dueDateStr} (${isKo ? `${cfg.days}일 주기` : `${cfg.days}-day cycle`})
              </span>
            </div>
            <span style="font-size: 12px; background: #ffffff; color: ${cfg.color}; padding: 6px 14px; border-radius: 8px; font-weight: 900; border: 1px solid ${cfg.borderColor};">
              ${isKo ? '검사 예정' : 'Scheduled'}
            </span>
          </div>

          <!-- Patient Baseline Clinical Summary Card -->
          <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px; margin-bottom: 24px;">
            <div style="font-weight: 800; font-size: 12px; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; display: flex; justify-content: space-between;">
              <span>${isKo ? '이전 검사 임상 요약' : 'Baseline Clinical Assessment'}</span>
              <span>${participantName} ${birthYear ? `(${birthYear}년생, ${age}세)` : ''}</span>
            </div>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '청각 평가 (WHO 2021 PTA4)' : 'Hearing (WHO 2021 PTA4)'}:</td>
                <td style="padding: 6px 0; font-weight: 800; color: #0f172a; text-align: right;">
                  ${hearingSummary.betterEarPta || '21.3 dB HL'} (${hearingSummary.whoClassification || (isKo ? '정상 청력 범위' : 'Normal Hearing')})
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '인지 선별 (Mini-Cog)' : 'Cognitive Screening (Mini-Cog)'}:</td>
                <td style="padding: 6px 0; font-weight: 800; color: #0f172a; text-align: right;">
                  ${cognitiveSummary.miniCogScore || '5/5'} (${cognitiveSummary.status || (isKo ? '정상 인지' : 'Normal')})
                </td>
              </tr>
              <tr>
                <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '복합 위험 계층 (Lancet 2024)' : 'Dual Risk Tier (Lancet 2024)'}:</td>
                <td style="padding: 6px 0; font-weight: 800; color: #7e22ce; text-align: right;">
                  ${dualRiskSummary.riskTier || (isKo ? 'Tier 1 - 저위험 유지군' : 'Tier 1 - Low Risk')}
                </td>
              </tr>
            </table>
          </div>

          <!-- Clinical Directives & Guidance -->
          <div style="margin-bottom: 26px;">
            <h3 style="font-size: 14px; font-weight: 900; color: #0f172a; margin-bottom: 8px;">
              ${isKo ? '주기별 맞춤 임상 지침' : 'Interval-Specific Clinical Guidance'}
            </h3>
            <p style="font-size: 13px; color: #475569; line-height: 1.55; margin-bottom: 12px;">
              ${isKo ? cfg.directiveKo : cfg.directiveEn}
            </p>
            <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.6;">
              ${(isKo ? cfg.guidanceKo : cfg.guidanceEn)
                .map((g) => `<li style="margin-bottom: 6px;">${g}</li>`)
                .join('')}
            </ul>
          </div>

          <!-- CTA Button -->
          <div style="text-align: center; margin-bottom: 28px;">
            <a href="${appUrl}" style="display: inline-block; background-color: #7e22ce; color: #ffffff; font-size: 14px; font-weight: 800; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 4px 12px rgba(126, 34, 206, 0.25);">
              ${isKo ? '지금 바로 청각·인지 재검사 시작하기 →' : 'Start Your Re-examination Now →'}
            </a>
          </div>

          <!-- Footer Notice -->
          <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
          <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0; line-height: 1.4;">
            본 메일은 OBLIGE AI 플랫폼에서 요청하신 정기 건강 추적 프로토콜에 따라 자동 발송되었습니다.<br />
            Copyright © EMBARGO MEDIA Inc. All rights reserved.
          </p>
        </div>
      `;

      const info = await transporter.sendMail({
        from: `"OBLIGE AI" <${gmailUser}>`,
        to: email,
        subject,
        html,
      });

      sentList.push({
        category,
        messageId: info.messageId,
        sentAt: new Date().toISOString(),
      });
    }

    return sendJson(res, 200, {
      success: true,
      count: sentList.length,
      categories: targetCategories,
      sentList,
      message: `Successfully sent ${sentList.length} retest reminders to ${email}`,
    });
  } catch (err: unknown) {
    console.error('[send-retest-reminder] Error:', err);
    const message = err instanceof Error ? err.message : 'Failed to send retest reminders';
    return sendJson(res, 500, { success: false, error: message });
  }
}

