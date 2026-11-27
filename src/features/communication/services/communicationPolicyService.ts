// Pure policy & URL builders for Kakao, Naver, WhatsApp, WeChat communication APIs.
// Contains no React Native or Expo imports so it executes in pure Node checks as well.

const ALLOWED_EXTERNAL_SCHEMES = new Set([
  'https:',
  'http:',
  'kakaotalk:',
  'kakaolink:',
  'kakaoplus:',
  'naversearchapp:',
  'whatsapp:',
  'weixin:',
  'wechat:',
]);

const NAVER_ALLOWED_HOSTS = [
  'naver.com',
  'blog.naver.com',
  'section.blog.naver.com',
  'cafe.naver.com',
  'brand.naver.com',
  'smartstore.naver.com',
  'talk.naver.com',
  'share.naver.com',
  'naver.me',
];

const KAKAO_ALLOWED_HOSTS = ['pf.kakao.com', 'center-pf.kakao.com', 'sharer.kakao.com', 'kakao.com'];

export interface ExternalTargets {
  configured: boolean;
  nativeSchemes: string[];
  webUrl: string | null;
}

export function isAllowedExternalUrl(raw: string): boolean {
  if (typeof raw !== 'string' || /[\r\n\u0000]/.test(raw)) {
    return false;
  }
  const value = raw.trim();
  if (!value || value.length > 8192) {
    return false;
  }
  try {
    const parsed = new URL(value);
    if (!ALLOWED_EXTERNAL_SCHEMES.has(parsed.protocol.toLowerCase())) {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeHttpsUrl(raw: string | undefined, allowedDomains?: readonly string[]): string | null {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value || !isAllowedExternalUrl(value)) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol.toLowerCase() !== 'https:') return null;
    if (allowedDomains && allowedDomains.length > 0) {
      const host = parsed.hostname.toLowerCase();
      const matched = allowedDomains.some(
        domain => host === domain || host.endsWith(`.${domain}`),
      );
      if (!matched) return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeWhatsAppPhone(raw: string | undefined): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';
  const digits = value.replace(/[^\d]/g, '').replace(/^00/, '');
  return digits.length >= 7 && digits.length <= 15 ? digits : '';
}

export function normalizeKakaoChannelId(raw: string | undefined): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (!value) return '';
  if (/^_[A-Za-z0-9]{4,32}$/.test(value)) {
    return value;
  }
  const validatedUrl = sanitizeHttpsUrl(value, ['pf.kakao.com', 'center-pf.kakao.com']);
  if (validatedUrl) {
    try {
      const segment = new URL(validatedUrl).pathname.split('/').filter(Boolean)[0] ?? '';
      if (/^_[A-Za-z0-9]{4,32}$/.test(segment)) {
        return segment;
      }
    } catch {
      return '';
    }
  }
  return '';
}

export function normalizeWeChatAppId(raw: string | undefined): string {
  const value = typeof raw === 'string' ? raw.trim() : '';
  return /^wx[A-Za-z0-9]{8,32}$/.test(value) ? value : '';
}

export function buildKakaoChannelTargets(input: {
  channelId?: string;
  channelUrl?: string;
  chat?: boolean;
}): ExternalTargets {
  const explicitUrl = sanitizeHttpsUrl(input.channelUrl, KAKAO_ALLOWED_HOSTS);
  const channelId = normalizeKakaoChannelId(input.channelId || explicitUrl || undefined);
  const suffix = input.chat ? '/chat' : '';

  if (channelId) {
    return {
      configured: true,
      nativeSchemes: [
        `kakaoplus://plusfriend/${input.chat ? 'chat' : 'home'}/${channelId}`,
        'kakaotalk://',
      ],
      webUrl: explicitUrl || `https://pf.kakao.com/${channelId}${suffix}`,
    };
  }

  if (explicitUrl) {
    return {
      configured: true,
      nativeSchemes: [],
      webUrl: explicitUrl,
    };
  }

  return {
    configured: false,
    nativeSchemes: ['kakaotalk://'],
    webUrl: null,
  };
}

export function buildKakaoShareTargets(input: {
  appKey?: string;
  title: string;
  description: string;
  shareUrl?: string;
}): {
  nativeLinkUrl: string | null;
  appCheckSchemes: string[];
} {
  const appKey = typeof input.appKey === 'string' && /^[A-Za-z0-9_-]{8,128}$/.test(input.appKey.trim())
    ? input.appKey.trim()
    : '';
  const validShareUrl = sanitizeHttpsUrl(input.shareUrl);

  let nativeLinkUrl: string | null = null;
  if (appKey && validShareUrl) {
    const templateObj = JSON.stringify({
      object_type: 'text',
      text: `${input.title}\n\n${input.description}`.slice(0, 200),
      link: {
        web_url: validShareUrl,
        mobile_web_url: validShareUrl,
      },
      button_title: 'OBLIGE에서 보기',
    });
    nativeLinkUrl = `kakaolink://send?appkey=${encodeURIComponent(appKey)}&appver=1.0&apiver=4.0&linkver=4.0&template_object=${encodeURIComponent(templateObj)}`;
  }

  return {
    nativeLinkUrl,
    appCheckSchemes: ['kakaolink://', 'kakaotalk://'],
  };
}

export function buildNaverShareTargets(input: {
  title: string;
  shareUrl?: string;
}): {
  webShareUrl: string | null;
  nativeAppUrl: string;
  webBlogFallbackUrl: string;
  appCheckSchemes: string[];
} {
  const validShareUrl = sanitizeHttpsUrl(input.shareUrl);
  const webShareUrl = validShareUrl
    ? `https://share.naver.com/web/shareView?url=${encodeURIComponent(validShareUrl)}&title=${encodeURIComponent(input.title.slice(0, 120))}`
    : null;
  const targetForInAppBrowser = webShareUrl ?? 'https://section.blog.naver.com/';
  return {
    webShareUrl,
    nativeAppUrl: `naversearchapp://inappbrowser?url=${encodeURIComponent(targetForInAppBrowser)}&version=1`,
    webBlogFallbackUrl: 'https://section.blog.naver.com/',
    appCheckSchemes: ['naversearchapp://'],
  };
}

export function buildNaverBrandHubTargets(hubUrl?: string): ExternalTargets {
  const validHubUrl = sanitizeHttpsUrl(hubUrl, NAVER_ALLOWED_HOSTS);
  if (!validHubUrl) {
    return {
      configured: false,
      nativeSchemes: ['naversearchapp://'],
      webUrl: null,
    };
  }
  return {
    configured: true,
    nativeSchemes: [`naversearchapp://inappbrowser?url=${encodeURIComponent(validHubUrl)}&version=1`],
    webUrl: validHubUrl,
  };
}

export function buildWhatsAppReportTargets(text: string): {
  universalUrl: string;
  nativeUrl: string;
  appCheckSchemes: string[];
} {
  const encodedText = encodeURIComponent(text);
  return {
    universalUrl: `https://wa.me/?text=${encodedText}`,
    nativeUrl: `whatsapp://send?text=${encodedText}`,
    appCheckSchemes: ['whatsapp://send'],
  };
}

export function buildWhatsAppConsultationTargets(input: {
  phone?: string;
  text: string;
}): ExternalTargets & { nativeSendUrl: string | null } {
  const digits = normalizeWhatsAppPhone(input.phone);
  if (!digits) {
    return {
      configured: false,
      nativeSchemes: ['whatsapp://send'],
      nativeSendUrl: null,
      webUrl: null,
    };
  }
  const encodedText = encodeURIComponent(input.text);
  return {
    configured: true,
    nativeSchemes: [`whatsapp://send?phone=${digits}&text=${encodedText}`],
    nativeSendUrl: `whatsapp://send?phone=${digits}&text=${encodedText}`,
    webUrl: `https://wa.me/${digits}?text=${encodedText}`,
  };
}

export function buildWeChatTargets(input: {
  appId?: string;
  consultUrl?: string;
  universalLink?: string;
}): ExternalTargets & { sdkAppId: string } {
  const sdkAppId = normalizeWeChatAppId(input.appId);
  const webFallback =
    sanitizeHttpsUrl(input.consultUrl) ?? sanitizeHttpsUrl(input.universalLink);

  const nativeSchemes: string[] = [];
  if (sdkAppId) {
    nativeSchemes.push(`weixin://app/${sdkAppId}/`);
  }
  nativeSchemes.push('weixin://dl/chat', 'weixin://', 'wechat://');

  return {
    configured: Boolean(sdkAppId || webFallback),
    sdkAppId,
    nativeSchemes,
    webUrl: webFallback,
  };
}

export function planExternalTargetSelection(input: {
  platformOS: 'ios' | 'android' | 'web' | string;
  nativeSchemes: string[];
  webUrl: string | null;
  canOpenMap: Record<string, boolean>;
}): { url: string; mode: 'native_app' | 'web_fallback' } | null {
  if (input.platformOS !== 'web') {
    for (const scheme of input.nativeSchemes) {
      if (isAllowedExternalUrl(scheme) && input.canOpenMap[scheme] === true) {
        return { url: scheme, mode: 'native_app' };
      }
    }
  }
  if (input.webUrl && isAllowedExternalUrl(input.webUrl) && input.canOpenMap[input.webUrl] !== false) {
    return { url: input.webUrl, mode: 'web_fallback' };
  }
  return null;
}

export interface WellnessReportInput {
  happinessScore: number | null;
  hearingScore: number | null;
  cognitionScore: number | null;
  statusText: string;
  todaySteps?: number | null;
  stepGoal?: number;
  averageSteps?: number | null;
  stepDays?: number;
  averageSleepText?: string;
  sleepDays?: number;
  generatedDateLabel?: string;
}

export function buildWellnessReportText(input: WellnessReportInput): string {
  // Never include personal identifiers (name, email, date of birth, or raw medical IDs).
  const lines = [
    'OBLIGE · 개인 웰니스 요약 리포트',
    input.generatedDateLabel ? `기준 일시: ${input.generatedDateLabel}` : '',
    `행복건강점수 (비진단 참고): ${input.happinessScore === null ? '미산정' : `${input.happinessScore} / 100`}`,
    `청력 응답 점수: ${input.hearingScore === null ? '미산정' : `${Math.round(input.hearingScore)} / 100`}`,
    `인지 활동 점수: ${input.cognitionScore === null ? '미산정' : `${Math.round(input.cognitionScore)} / 100`}`,
    `요약 상태: ${input.statusText}`,
    input.todaySteps !== null && input.todaySteps !== undefined
      ? `오늘 걸음 수: ${input.todaySteps.toLocaleString('ko-KR')}걸음 (목표 ${(input.stepGoal ?? 8000).toLocaleString('ko-KR')})`
      : '',
    input.averageSteps !== null && input.averageSteps !== undefined
      ? `최근 7일 평균 걸음 수: ${input.averageSteps.toLocaleString('ko-KR')}걸음 (${input.stepDays ?? 0}일)`
      : '',
    input.averageSleepText && input.averageSleepText !== '—'
      ? `최근 7일 평균 수면 기록: ${input.averageSleepText} (${input.sleepDays ?? 0}일)`
      : '',
    '※ 이 리포트는 개인 웰니스 기록 참고 요약이며 의료기관의 공식 진단·임상 점수가 아닙니다.',
  ];
  return lines.filter(Boolean).join('\n');
}
