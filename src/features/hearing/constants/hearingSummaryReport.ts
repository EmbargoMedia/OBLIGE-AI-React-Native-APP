import { ENT_WELLNESS_DISCLAIMER_EN, ENT_WELLNESS_DISCLAIMER_KO } from '@/shared/constants/medicalDisclaimer';
export type HearingReportVariant = 'detailed' | 'summary';
export const hearingReportLabels: Record<HearingReportVariant, string> = {
  detailed: '상세 청력 기록 PDF', summary: '한 페이지 요약 PDF',
};
export const hearingSummaryScoreNotice = '기록 점수는 문진·소리 항목의 완료 정도입니다. 100점도 정상 청력이나 낮은 위험을 의미하지 않습니다. 들림 비율과 불편 건수는 별도 응답 기록이며 건강 점수로 합산하지 않습니다.';
export const hearingSummaryClinicalNotice = `비진단 안내: ${ENT_WELLNESS_DISCLAIMER_KO} (${ENT_WELLNESS_DISCLAIMER_EN}) 이 문서는 사용자 응답을 요약한 참고용 기록이며 의료기관 발급 결과가 아닙니다. 40·50·60·70은 미교정 재생 설정입니다. 실제 청력역치·난청 등급·인지 점수·WHO 청력 점수는 산정하지 않습니다.`;
export const hearingSummaryPrivacyNotice = '이름·생년월일·이메일·개별 문진 응답은 제외했습니다. 건강 관련 기록이므로 안전하게 보관하세요. 전체 응답과 참고표는 별도의 상세 PDF에서 확인할 수 있습니다.';
export const hearingSummaryPrintSize = { width: 595.28, height: 841.89 };
