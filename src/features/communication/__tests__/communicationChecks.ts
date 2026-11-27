import {
  buildKakaoChannelTargets,
  buildKakaoShareTargets,
  buildNaverBrandHubTargets,
  buildNaverShareTargets,
  buildWeChatTargets,
  buildWellnessReportText,
  buildWhatsAppConsultationTargets,
  buildWhatsAppReportTargets,
  isAllowedExternalUrl,
  normalizeKakaoChannelId,
  normalizeWeChatAppId,
  normalizeWhatsAppPhone,
  planExternalTargetSelection,
  sanitizeHttpsUrl,
} from '@/features/communication/services/communicationPolicyService';

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

// Pure regression checks for Kakao, Naver, WhatsApp, WeChat communication URLs & defensive linking.
export function runCommunicationChecks() {
  let count = 0;
  const verify = (cond: boolean, msg: string) => {
    check(cond, msg);
    count += 1;
  };

  // 1. Security: Reject unsafe schemes & credentialed URLs
  verify(!isAllowedExternalUrl('javascript:alert(1)'), 'Reject javascript: URLs');
  verify(!isAllowedExternalUrl('data:text/html,<h1>x</h1>'), 'Reject data: URLs');
  verify(!isAllowedExternalUrl('file:///etc/passwd'), 'Reject file: URLs');
  verify(!isAllowedExternalUrl('https://user:pass@wa.me/123'), 'Reject credentialed URLs');
  verify(!isAllowedExternalUrl('https://pf.kakao.com/_abc\n'), 'Reject URLs containing trailing newlines');
  verify(!isAllowedExternalUrl('https://pf.kakao.com/_abc\nfoo'), 'Reject URLs containing embedded newlines');
  verify(isAllowedExternalUrl('https://wa.me/821012345678?text=hi'), 'Allow standard wa.me HTTPS URL');
  verify(isAllowedExternalUrl('weixin://dl/chat'), 'Allow WeChat SDK scheme');
  verify(sanitizeHttpsUrl('https://evil.com', ['naver.com']) === null, 'Restrict Naver hub domains cleanly');

  // 2. Kakao channel & report share targets
  verify(normalizeKakaoChannelId('_abCd12') === '_abCd12', 'Accept Kakao channel public ID');
  verify(
    normalizeKakaoChannelId('https://pf.kakao.com/_xYz789/chat') === '_xYz789',
    'Extract Kakao channel ID from pf.kakao.com URL',
  );
  const kakaoMissing = buildKakaoChannelTargets({});
  verify(!kakaoMissing.configured && kakaoMissing.webUrl === null, 'Unconfigured Kakao channel stays honest');
  const kakaoChannel = buildKakaoChannelTargets({ channelId: '_xYz789', chat: true });
  verify(
    kakaoChannel.configured &&
      kakaoChannel.webUrl === 'https://pf.kakao.com/_xYz789/chat' &&
      kakaoChannel.nativeSchemes[0] === 'kakaoplus://plusfriend/chat/_xYz789',
    'Build KakaoTalk official customer channel native + HTTPS targets',
  );
  const kakaoShareWithKey = buildKakaoShareTargets({
    appKey: 'publicKakaoKey123',
    title: 'OBLIGE 리포트',
    description: '요약',
    shareUrl: 'https://oblige.example.com/report',
  });
  verify(
    Boolean(kakaoShareWithKey.nativeLinkUrl?.startsWith('kakaolink://send?')),
    'Build KakaoLink v4 scheme URL when public key and HTTPS link exist',
  );
  const kakaoShareWithoutUrl = buildKakaoShareTargets({
    appKey: 'publicKakaoKey123',
    title: 'OBLIGE 리포트',
    description: '요약',
  });
  verify(kakaoShareWithoutUrl.nativeLinkUrl === null, 'Do not emit kakaolink:// without public share URL');

  // 3. Naver sharing & official brand hub linking
  const naverShare = buildNaverShareTargets({
    title: '건강 리포트',
    shareUrl: 'https://oblige.example.com/article?id=1',
  });
  verify(
    Boolean(
      naverShare.webShareUrl?.startsWith('https://share.naver.com/web/shareView?') &&
        naverShare.nativeAppUrl.startsWith('naversearchapp://inappbrowser?url='),
    ),
    'Build Naver web share and native search app URLs',
  );
  const naverHubUnconfigured = buildNaverBrandHubTargets('');
  verify(!naverHubUnconfigured.configured, 'Unconfigured Naver brand hub stays honest');
  verify(
    buildNaverBrandHubTargets('https://phishing.example.net/oblige').configured === false,
    'Reject non-Naver domain for Naver Brand Hub',
  );
  const naverHub = buildNaverBrandHubTargets('https://brand.naver.com/oblige');
  verify(
    naverHub.configured &&
      naverHub.webUrl === 'https://brand.naver.com/oblige' &&
      naverHub.nativeSchemes[0].startsWith('naversearchapp://inappbrowser?'),
    'Allow valid Naver Brand Hub HTTPS domain and native app wrapper',
  );

  // 4. WhatsApp universal deep-links (wa.me) for report delivery & global consultations
  verify(normalizeWhatsAppPhone('+82 10-1234-5678') === '821012345678', 'Normalize WhatsApp E.164 phone number');
  verify(normalizeWhatsAppPhone('123') === '', 'Reject invalid short phone numbers');
  const waReport = buildWhatsAppReportTargets('Hello Report');
  verify(waReport.universalUrl === 'https://wa.me/?text=Hello%20Report', 'Build wa.me report URL');
  const waConsultMissing = buildWhatsAppConsultationTargets({ phone: '', text: 'Consult' });
  verify(!waConsultMissing.configured && waConsultMissing.webUrl === null, 'Reject unconfigured WhatsApp inquiry phone');
  const waConsult = buildWhatsAppConsultationTargets({ phone: '+82-10-9999-8888', text: 'Inquiry' });
  verify(
    waConsult.configured && waConsult.webUrl === 'https://wa.me/821099998888?text=Inquiry',
    'Build direct wa.me global consultation URL',
  );

  // 5. WeChat Open SDK scheme handling
  verify(normalizeWeChatAppId('wx1234567890abcdef') === 'wx1234567890abcdef', 'Accept valid wx... WeChat App ID');
  verify(normalizeWeChatAppId('invalid_id') === '', 'Reject malformed WeChat App ID');
  const wechatTargets = buildWeChatTargets({
    appId: 'wx1234567890abcdef',
    consultUrl: 'https://work.weixin.qq.com/kfid/example',
  });
  verify(
    wechatTargets.sdkAppId === 'wx1234567890abcdef' &&
      wechatTargets.nativeSchemes[0] === 'weixin://app/wx1234567890abcdef/' &&
      wechatTargets.nativeSchemes.includes('weixin://dl/chat') &&
      wechatTargets.nativeSchemes.includes('weixin://'),
    'Order WeChat Open SDK app scheme before generic weixin schemes',
  );

  // 6. Defensive canOpenURL target planner (no crash when native app is absent)
  const missingNativeFallsBackToWeb = planExternalTargetSelection({
    platformOS: 'ios',
    nativeSchemes: kakaoChannel.nativeSchemes,
    webUrl: kakaoChannel.webUrl,
    canOpenMap: {
      'kakaoplus://plusfriend/chat/_xYz789': false,
      'kakaotalk://': false,
      'https://pf.kakao.com/_xYz789/chat': true,
    },
  });
  verify(
    missingNativeFallsBackToWeb?.mode === 'web_fallback' &&
      missingNativeFallsBackToWeb.url === 'https://pf.kakao.com/_xYz789/chat',
    'Fall back cleanly to HTTPS channel when KakaoTalk native app is not installed',
  );

  const webIgnoresCustomSchemes = planExternalTargetSelection({
    platformOS: 'web',
    nativeSchemes: ['weixin://dl/chat', 'weixin://'],
    webUrl: 'https://work.weixin.qq.com/kfid/example',
    canOpenMap: {
      'weixin://dl/chat': true,
      'https://work.weixin.qq.com/kfid/example': true,
    },
  });
  verify(
    webIgnoresCustomSchemes?.mode === 'web_fallback',
    'Web target planner skips custom mobile schemes cleanly',
  );

  const completelyAbsentAppReturnsNull = planExternalTargetSelection({
    platformOS: 'android',
    nativeSchemes: ['weixin://dl/chat', 'weixin://', 'wechat://'],
    webUrl: null,
    canOpenMap: {
      'weixin://dl/chat': false,
      'weixin://': false,
      'wechat://': false,
    },
  });
  verify(completelyAbsentAppReturnsNull === null, 'Return null cleanly when external app is not installed and no web URL exists');

  // 7. Wellness report summary omits personal identifiers and includes non-diagnostic notice
  const reportText = buildWellnessReportText({
    happinessScore: 84,
    hearingScore: 90,
    cognitionScore: 78,
    statusText: '청력 50% + 인지 50% · 자체 참고 지수',
    todaySteps: 6420,
    stepGoal: 8000,
    averageSteps: 7100,
    stepDays: 6,
    averageSleepText: '7시간 15분',
    sleepDays: 6,
    generatedDateLabel: '2026. 11. 20.',
  });
  verify(
    reportText.includes('84 / 100') &&
      reportText.includes('공식 진단·임상 점수가 아닙니다') &&
      !reportText.includes('@'),
    'Wellness report formats summary scores honestly without email PII',
  );

  return { passed: true, tests: count };
}
