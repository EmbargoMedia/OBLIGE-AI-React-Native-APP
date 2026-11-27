import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { preReleaseUiAccess } from '@/core/config/config';
import { canExportLocalHearingPdf } from '@/core/privacy/services/uiAccessService';
import type { HearingResult, HearingSharePlatform } from '@/features/hearing/constants/hearingTest';
import type { useHearingEmailVerification } from '@/features/hearing/hooks/useHearingEmailVerification';
import { useHearingShareConsent } from '@/features/hearing/hooks/useHearingShareConsent';
import { HearingButton, HearingCheck } from '@/features/hearing/components/HearingTestUI';
import { HearingEmailPanel } from '@/features/hearing/components/HearingEmailPanel';
import { HearingEmailDeliveryCard } from '@/features/hearing/components/HearingEmailDeliveryCard';
import { HearingShareOptions } from '@/features/hearing/components/HearingShareOptions';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
interface HearingDeliveryStepProps { result: HearingResult; verification: ReturnType<typeof useHearingEmailVerification>; busy: boolean; onPdf: () => void; onSummaryPdf: () => void; onShare: (platform: HearingSharePlatform) => void; }
export const HearingDeliveryStep = memo(function HearingDeliveryStep({ result, verification, busy, onPdf, onSummaryPdf, onShare }: HearingDeliveryStepProps) {
  const consent = useHearingShareConsent(true);
  const pdfAllowed = canExportLocalHearingPdf(verification.verified);
  return <View style={s.stack}>
    <HearingImagePanel image="result" hero><Text style={s.kicker}>KEEP & SHARE · YOUR PRIVATE JOURNAL</Text><Text accessibilityRole="header" style={s.title}>나의 기록을 보관하세요</Text><Text style={s.caption}>필요할 때 다시 읽고, 소중한 사람과 함께 살펴보세요.</Text></HearingImagePanel>
    <View style={s.card}><Text style={s.kicker}>QUICK SUMMARY · A4 한 페이지</Text><Text style={s.section}>핵심 기록만, 한눈에</Text><Text style={s.body}>기록 점수·소리 들림 응답 비율·문진 불편 응답·핵심 인사이트와 다음 확인 안내를 한 페이지로 보관합니다.</Text>{result.profile.participant === 'infant' ? <Text style={s.caption}>영유아는 들림 비율·불편 지표 대신 보호자 관찰·미관찰·판단 어려움과 문진 완료 수를 표시합니다.</Text> : null}<Text style={s.caption}>기록 점수는 완료 정도이며 건강 점수가 아닙니다. 100점도 정상 청력을 의미하지 않습니다. 이름·생년월일·이메일·개별 응답은 제외하되 비진단 안내는 포함합니다.</Text><HearingButton label="한 페이지 요약 PDF 저장" icon="download" busy={busy} disabled={!pdfAllowed} onPress={onSummaryPdf}/></View>
    <View style={s.card}><Text style={s.section}>상세 청력 기록 PDF</Text><Text style={s.body}>문진·소리 통합 기록 점수, 귀별·음역대별 반응과 인사이트, 실제 문진 응답 전체를 담은 참고용 결과입니다.</Text>{result.profile.participant === 'adult' ? <Text style={s.caption}>40·50·60·70 교정 출력 설계 예시와 성인 청력 상태 참고표를 부록에 포함합니다. 실측 교정값이 없어 개인 청력역치·난청 등급은 산정하지 않습니다.</Text> : null}<Text style={s.caption}>PDF에는 이름·생년월일·이메일이 포함됩니다. 의료기관 발급 문서가 아니며 안전하게 보관해 주세요.</Text><HearingButton secondary label="상세 기록 PDF 저장" icon="file-text" busy={busy} disabled={!pdfAllowed} onPress={onPdf}/>{preReleaseUiAccess ? <Text style={s.caption}>배포 전에는 로그인·이메일 인증 없이 요약·상세 PDF를 기기에 저장할 수 있습니다. 계정 저장이나 이메일 전송은 실행되지 않습니다.</Text> : !verification.verified ? <Text style={s.caption}>요약·상세 PDF는 현재 계정 이메일 인증 후 저장할 수 있습니다. 테스트와 공유는 인증 없이 이용할 수 있습니다.</Text> : null}</View>
    {!verification.verified ? <HearingEmailPanel verification={verification}/> : null}
    <View style={s.hero}><Text style={s.title}>친구·가족에게 공유</Text><Text style={s.caption}>이름·생년월일·이메일·개별 문진 응답·구매 의향은 공유 텍스트에서 제외합니다. 그래도 건강 관련 기록이므로 수신자와 공개 범위를 확인하세요.</Text><HearingCheck label="건강 관련 기록을 선택한 외부 서비스로 공유하거나 복사하는 데 동의합니다." value={consent.accepted} disabled={busy} onChange={consent.toggle}/></View>
    <HearingShareOptions enabled={consent.accepted} busy={busy} onShare={onShare}/>
    <HearingButton secondary label="식별 정보 없는 결과 복사" icon="copy" disabled={!consent.accepted || busy} onPress={() => onShare('copy')}/>
    <Text style={s.caption}>카카오톡·네이버·WhatsApp(wa.me)·WeChat 실행 전 앱 설치 여부를 안전하게 확인합니다. 앱이 설치되지 않은 환경에서는 복사 또는 기기 공유 메뉴로 전환됩니다.</Text>
    <HearingEmailDeliveryCard result={result} verification={verification} parentBusy={busy}/>
  </View>;
});
