import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  getCommunicationRuntimeConfig,
  type WellnessReportSharePlatform,
} from '@/features/communication/constants/communication';
import {
  buildKakaoChannelTargets,
  buildKakaoShareTargets,
  buildNaverBrandHubTargets,
  buildNaverShareTargets,
  buildWeChatTargets,
  buildWellnessReportText,
  buildWhatsAppConsultationTargets,
  buildWhatsAppReportTargets,
  type WellnessReportInput,
} from '@/features/communication/services/communicationPolicyService';
import {
  openWithDefensiveFallback,
  safeCanOpenURL,
  safeOpenURL,
} from '@/features/communication/services/communicationLinkingService';

export type CommunicationActionStatus =
  | 'opened_app'
  | 'opened_web'
  | 'shared_sheet'
  | 'copied_fallback'
  | 'app_not_installed'
  | 'not_configured';

export interface CommunicationActionResult {
  ok: boolean;
  status: CommunicationActionStatus;
  message: string;
}

export async function shareViaKakao(input: {
  title: string;
  text: string;
  shareUrl?: string;
}): Promise<CommunicationActionResult> {
  const cfg = getCommunicationRuntimeConfig();
  const fullText = input.shareUrl ? `${input.text}\n\n${input.shareUrl}` : input.text;
  const targets = buildKakaoShareTargets({
    appKey: cfg.kakaoAppKey,
    title: input.title,
    description: input.text,
    shareUrl: input.shareUrl,
  });

  if (Platform.OS !== 'web') {
    const kakaoTalkInstalled = await safeCanOpenURL('kakaotalk://');
    const kakaoLinkAvailable = targets.nativeLinkUrl
      ? await safeCanOpenURL(targets.nativeLinkUrl)
      : false;

    if (targets.nativeLinkUrl && kakaoLinkAvailable && (await safeOpenURL(targets.nativeLinkUrl))) {
      return {
        ok: true,
        status: 'opened_app',
        message: '카카오톡으로 공유 화면을 열었습니다.',
      };
    }

    await Clipboard.setStringAsync(fullText);
    const shareResponse = await Share.share(
      { title: input.title, message: fullText },
      { dialogTitle: '카카오톡으로 공유' },
    );

    if (shareResponse.action === Share.dismissedAction) {
      return {
        ok: true,
        status: kakaoTalkInstalled ? 'copied_fallback' : 'app_not_installed',
        message: kakaoTalkInstalled
          ? '공유 메뉴를 닫았습니다. 내용은 클립보드에 복사되어 있습니다.'
          : '카카오톡이 설치되어 있지 않아 내용을 클립보드에 복사했습니다.',
      };
    }

    return {
      ok: true,
      status: kakaoTalkInstalled ? 'shared_sheet' : 'app_not_installed',
      message: kakaoTalkInstalled
        ? '공유 메뉴에서 카카오톡을 선택해 전달해 주세요.'
        : '카카오톡 설치가 확인되지 않아 기기 공유 메뉴를 열었습니다. 내용은 클립보드에도 복사되었습니다.',
    };
  }

  await Clipboard.setStringAsync(fullText);
  return {
    ok: true,
    status: 'copied_fallback',
    message: '내용을 복사했습니다. 카카오톡에서 대화 상대를 선택해 붙여넣어 공유해 주세요.',
  };
}

export async function openKakaoCustomerChannel(options?: {
  chat?: boolean;
}): Promise<CommunicationActionResult> {
  const cfg = getCommunicationRuntimeConfig();
  const targets = buildKakaoChannelTargets({
    channelId: cfg.kakaoChannelId,
    channelUrl: cfg.kakaoChannelUrl,
    chat: options?.chat ?? true,
  });

  if (!targets.configured) {
    return {
      ok: false,
      status: 'not_configured',
      message:
        '카카오톡 공식 채널 주소(EXPO_PUBLIC_KAKAO_CHANNEL_ID 또는 EXPO_PUBLIC_KAKAO_CHANNEL_URL)가 아직 설정되지 않았습니다.',
    };
  }

  const outcome = await openWithDefensiveFallback({
    nativeSchemes: targets.nativeSchemes,
    webUrl: targets.webUrl,
  });

  if (!outcome.opened) {
    return {
      ok: false,
      status: 'app_not_installed',
      message: '카카오톡 공식 채널을 열 수 없습니다. 카카오톡 앱 설치 또는 네트워크 연결을 확인해 주세요.',
    };
  }

  return {
    ok: true,
    status: outcome.mode === 'native_app' ? 'opened_app' : 'opened_web',
    message:
      outcome.mode === 'native_app'
        ? '카카오톡 공식 채널을 열었습니다.'
        : '웹 브라우저에서 카카오톡 공식 채널을 열었습니다.',
  };
}

export async function shareViaNaver(input: {
  title: string;
  text: string;
  shareUrl?: string;
}): Promise<CommunicationActionResult> {
  const fullText = input.shareUrl ? `${input.text}\n\n${input.shareUrl}` : input.text;
  await Clipboard.setStringAsync(fullText);

  const targets = buildNaverShareTargets({
    title: input.title,
    shareUrl: input.shareUrl,
  });

  const naverAppInstalled = Platform.OS !== 'web' ? await safeCanOpenURL('naversearchapp://') : false;

  if (targets.webShareUrl) {
    const outcome = await openWithDefensiveFallback({
      nativeSchemes: naverAppInstalled ? [targets.nativeAppUrl] : [],
      webUrl: targets.webShareUrl,
    });
    if (outcome.opened) {
      return {
        ok: true,
        status: outcome.mode === 'native_app' ? 'opened_app' : 'opened_web',
        message: '네이버 공유 화면을 열었습니다. 상세 내용도 클립보드에 복사되었습니다.',
      };
    }
  } else {
    const outcome = await openWithDefensiveFallback({
      nativeSchemes: naverAppInstalled ? [targets.nativeAppUrl] : [],
      webUrl: targets.webBlogFallbackUrl,
    });
    if (outcome.opened) {
      return {
        ok: true,
        status: outcome.mode === 'native_app' ? 'opened_app' : 'opened_web',
        message: '내용을 복사했습니다. 네이버 블로그에서 글을 작성하고 붙여넣어 공유해 주세요.',
      };
    }
  }

  return {
    ok: true,
    status: 'copied_fallback',
    message: '내용을 클립보드에 복사했습니다. 네이버 앱이나 브라우저에서 붙여넣어 공유해 주세요.',
  };
}

export async function openNaverBrandHub(): Promise<CommunicationActionResult> {
  const cfg = getCommunicationRuntimeConfig();
  const targets = buildNaverBrandHubTargets(cfg.naverBrandHubUrl);

  if (!targets.configured) {
    return {
      ok: false,
      status: 'not_configured',
      message:
        '네이버 공식 브랜드 허브 주소(EXPO_PUBLIC_NAVER_BRAND_HUB_URL)가 아직 설정되지 않았습니다.',
    };
  }

  const outcome = await openWithDefensiveFallback({
    nativeSchemes: targets.nativeSchemes,
    webUrl: targets.webUrl,
  });

  if (!outcome.opened) {
    return {
      ok: false,
      status: 'app_not_installed',
      message: '네이버 브랜드 허브를 열 수 없습니다. 기기의 브라우저 또는 네이버 앱 설정을 확인해 주세요.',
    };
  }

  return {
    ok: true,
    status: outcome.mode === 'native_app' ? 'opened_app' : 'opened_web',
    message:
      outcome.mode === 'native_app'
        ? '네이버 앱에서 공식 브랜드 허브를 열었습니다.'
        : '공식 네이버 브랜드 허브 페이지를 열었습니다.',
  };
}

export async function shareViaWhatsApp(input: {
  title: string;
  text: string;
}): Promise<CommunicationActionResult> {
  const targets = buildWhatsAppReportTargets(input.text);
  const appInstalled = Platform.OS !== 'web' ? await safeCanOpenURL('whatsapp://send') : false;

  if (await safeOpenURL(targets.universalUrl)) {
    return {
      ok: true,
      status: appInstalled ? 'opened_app' : 'opened_web',
      message: appInstalled
        ? 'WhatsApp에서 수신자를 선택한 후 리포트를 전달해 주세요.'
        : 'WhatsApp 유니버설 링크를 열었습니다. 앱이 없으면 WhatsApp 웹 또는 설치 안내에서 이어서 진행할 수 있습니다.',
    };
  }

  if (Platform.OS !== 'web' && appInstalled && (await safeOpenURL(targets.nativeUrl))) {
    return {
      ok: true,
      status: 'opened_app',
      message: 'WhatsApp에서 수신자를 선택한 후 리포트를 전달해 주세요.',
    };
  }

  await Clipboard.setStringAsync(input.text);
  return {
    ok: true,
    status: 'app_not_installed',
    message: 'WhatsApp 링크를 열 수 없어 내용을 클립보드에 복사했습니다.',
  };
}

export async function openWhatsAppConsultation(
  inquiryText = '안녕하세요. OBLIGE 글로벌 건강 상담을 문의드립니다.',
): Promise<CommunicationActionResult> {
  const cfg = getCommunicationRuntimeConfig();
  const targets = buildWhatsAppConsultationTargets({
    phone: cfg.whatsappConsultNumber,
    text: inquiryText,
  });

  if (!targets.configured || !targets.webUrl) {
    return {
      ok: false,
      status: 'not_configured',
      message:
        'WhatsApp 글로벌 상담 번호(EXPO_PUBLIC_WHATSAPP_CONSULT_NUMBER)가 아직 설정되지 않았습니다.',
    };
  }

  const appInstalled = Platform.OS !== 'web' ? await safeCanOpenURL('whatsapp://send') : false;
  if (await safeOpenURL(targets.webUrl)) {
    return {
      ok: true,
      status: appInstalled ? 'opened_app' : 'opened_web',
      message: appInstalled
        ? 'WhatsApp 글로벌 상담 대화를 열었습니다.'
        : 'WhatsApp 글로벌 상담 링크(wa.me)를 열었습니다.',
    };
  }

  if (Platform.OS !== 'web' && targets.nativeSendUrl && (await safeOpenURL(targets.nativeSendUrl))) {
    return {
      ok: true,
      status: 'opened_app',
      message: 'WhatsApp 글로벌 상담 대화를 열었습니다.',
    };
  }

  await Clipboard.setStringAsync(inquiryText);
  return {
    ok: false,
    status: 'app_not_installed',
    message: 'WhatsApp을 열 수 없어 상담 문의 문구를 클립보드에 복사했습니다.',
  };
}

export async function shareViaWeChat(input: {
  title: string;
  text: string;
  isPatientInquiry?: boolean;
}): Promise<CommunicationActionResult> {
  const cfg = getCommunicationRuntimeConfig();
  const targets = buildWeChatTargets({
    appId: cfg.wechatAppId,
    consultUrl: cfg.wechatConsultUrl,
    universalLink: cfg.wechatUniversalLink,
  });

  await Clipboard.setStringAsync(input.text);

  if (Platform.OS !== 'web') {
    const outcome = await openWithDefensiveFallback({
      nativeSchemes: targets.nativeSchemes,
      webUrl: input.isPatientInquiry ? targets.webUrl : null,
    });

    if (outcome.opened && outcome.mode === 'native_app') {
      return {
        ok: true,
        status: 'opened_app',
        message: '내용을 클립보드에 복사하고 WeChat을 열었습니다. 대화창에 붙여넣어 전달해 주세요.',
      };
    }

    if (outcome.opened && outcome.mode === 'web_fallback') {
      return {
        ok: true,
        status: 'opened_web',
        message: 'WeChat 앱이 설치되어 있지 않아 공식 안내 페이지를 열고 문의 내용을 복사했습니다.',
      };
    }

    if (!input.isPatientInquiry) {
      const shareResult = await Share.share(
        { title: input.title, message: input.text },
        { dialogTitle: 'WeChat으로 전달' },
      );
      return {
        ok: true,
        status: shareResult.action === Share.dismissedAction ? 'app_not_installed' : 'shared_sheet',
        message:
          'WeChat 앱이 설치되어 있지 않아 내용을 클립보드에 복사하고 기기 공유 메뉴를 확인했습니다.',
      };
    }

    return {
      ok: false,
      status: 'app_not_installed',
      message: 'WeChat 앱이 설치되어 있지 않습니다. 문의 내용은 클립보드에 복사되었습니다.',
    };
  }

  if (input.isPatientInquiry && targets.webUrl && (await safeOpenURL(targets.webUrl))) {
    return {
      ok: true,
      status: 'opened_web',
      message: 'WeChat 국제 환자 안내 페이지를 열고 문의 내용을 클립보드에 복사했습니다.',
    };
  }

  return {
    ok: true,
    status: 'copied_fallback',
    message: '내용을 클립보드에 복사했습니다. WeChat 앱에서 수신자를 선택하고 붙여넣어 전달해 주세요.',
  };
}

export function openWeChatPatientCommunication(
  inquiryText = 'Hello OBLIGE Care Team, I would like to inquire about international patient consultation.',
): Promise<CommunicationActionResult> {
  return shareViaWeChat({
    title: 'OBLIGE · WeChat 국제 환자 문의',
    text: inquiryText,
    isPatientInquiry: true,
  });
}

export async function shareReportText(
  input: { title: string; text: string; shareUrl?: string },
  platform: WellnessReportSharePlatform,
): Promise<string> {
  if (platform === 'copy') {
    await Clipboard.setStringAsync(input.text);
    return '개인 식별 정보를 제외한 리포트 내용을 복사했습니다.';
  }
  if (platform === 'kakao') {
    return (await shareViaKakao(input)).message;
  }
  if (platform === 'naver') {
    return (await shareViaNaver(input)).message;
  }
  if (platform === 'whatsapp') {
    return (await shareViaWhatsApp(input)).message;
  }
  return (await shareViaWeChat(input)).message;
}

export async function shareWellnessReport(
  report: WellnessReportInput,
  platform: WellnessReportSharePlatform,
): Promise<string> {
  const text = buildWellnessReportText(report);
  return shareReportText({ title: 'OBLIGE · 행복건강 요약 리포트', text }, platform);
}
