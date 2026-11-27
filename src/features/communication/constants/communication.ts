// Client-safe communication handles & public SDK scheme definitions.
// Private API secrets (REST keys, client secrets, AppSecret) never belong in EXPO_PUBLIC_*.

export type CommunicationChannelId =
  | 'kakao_channel'
  | 'naver_brand_hub'
  | 'whatsapp_consult'
  | 'wechat_patient';

export type WellnessReportSharePlatform =
  | 'kakao'
  | 'naver'
  | 'whatsapp'
  | 'wechat'
  | 'copy';

export interface CommunicationChannelDescriptor {
  id: CommunicationChannelId;
  title: string;
  subtitle: string;
  badge: string;
  icon: 'comment' | 'whatsapp' | 'wechat';
  letter?: string;
}

export const communicationChannels: readonly CommunicationChannelDescriptor[] = [
  {
    id: 'kakao_channel',
    title: '카카오톡 공식 채널',
    subtitle: '웰니스 리포트 안내 · 고객 지원',
    badge: 'KakaoTalk',
    icon: 'comment',
  },
  {
    id: 'naver_brand_hub',
    title: '네이버 브랜드 허브',
    subtitle: '공식 브랜드 소식 · 안내 허브',
    badge: 'NAVER',
    icon: 'comment',
    letter: 'N',
  },
  {
    id: 'whatsapp_consult',
    title: 'WhatsApp 글로벌 상담',
    subtitle: '해외 상담 문의 · 리포트 전달',
    badge: 'wa.me',
    icon: 'whatsapp',
  },
  {
    id: 'wechat_patient',
    title: 'WeChat 국제 환자 지원',
    subtitle: '국제 환자 커뮤니케이션 · Open SDK',
    badge: 'WeChat',
    icon: 'wechat',
  },
] as const;

export const wellnessSharePlatforms: readonly {
  value: WellnessReportSharePlatform;
  label: string;
  icon: 'comment' | 'whatsapp' | 'wechat' | 'copy';
  letter?: string;
}[] = [
  { value: 'kakao', label: '카카오톡', icon: 'comment' },
  { value: 'naver', label: '네이버', icon: 'comment', letter: 'N' },
  { value: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp' },
  { value: 'wechat', label: 'WeChat', icon: 'wechat' },
  { value: 'copy', label: '리포트 복사', icon: 'copy' },
] as const;

export function getCommunicationRuntimeConfig() {
  return {
    kakaoAppKey: (process.env.EXPO_PUBLIC_KAKAO_APP_KEY ?? '').trim(),
    kakaoChannelId: (process.env.EXPO_PUBLIC_KAKAO_CHANNEL_ID ?? '').trim(),
    kakaoChannelUrl: (process.env.EXPO_PUBLIC_KAKAO_CHANNEL_URL ?? '').trim(),
    naverBrandHubUrl: (process.env.EXPO_PUBLIC_NAVER_BRAND_HUB_URL ?? '').trim(),
    whatsappConsultNumber: (process.env.EXPO_PUBLIC_WHATSAPP_CONSULT_NUMBER ?? '').trim(),
    wechatAppId: (process.env.EXPO_PUBLIC_WECHAT_APP_ID ?? '').trim(),
    wechatConsultUrl: (process.env.EXPO_PUBLIC_WECHAT_CONSULT_URL ?? '').trim(),
    wechatUniversalLink: (process.env.EXPO_PUBLIC_WECHAT_UNIVERSAL_LINK ?? '').trim(),
  };
}
