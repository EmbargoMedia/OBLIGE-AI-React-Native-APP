import { hearingScoreDesignRows, hearingScoreDesignNotice, hearingScoreValidationNotice, hearingScorePendingLabel } from '@/features/hearing/constants/hearingScoreDesign';
import { hearingAdvisoryNotice, hearingAdvisoryScopeNotice } from '@/features/hearing/constants/hearingAdvisory';
import { hearingCalibrationNotice, hearingCalibrationRequirements } from '@/features/hearing/constants/hearingMetrics';
import { hearingDisclaimer } from '@/features/hearing/constants/hearingTest';
import { theme } from '@/shared/theme/theme';

// Callable static-copy checks, not clinical validation. No measurements or participant fixtures.
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map(offset => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
export function runHearingScoreDesignChecks(): boolean {
  const expected = [
    ['90~100', '정상', '양호'], ['80~89', '정상 범위 내 변화', '양호'],
    ['60~79', '경도 위험', '주의'], ['40~59', '중등도 위험', '관리 필요'],
    ['20~39', '고위험', '전문검사 권장'], ['0~19', '매우 높은 위험', '전문검사 필요'],
  ];
  check(hearingScoreDesignRows.length === expected.length, 'All six user-supplied UX bands must be preserved.');
  hearingScoreDesignRows.forEach((row, index) => {
    const target = expected[index];
    check(row.range === target[0] && row.status === target[1] && row.result === target[2], 'UX display bands and labels must not be altered.');
  });
  check(hearingScoreDesignNotice.includes('제품용 UX 설계안') && hearingScoreDesignNotice.includes('개인의 정상 여부나 위험도를 판정하지'), 'Design labels must not be presented as personal diagnosis.');
  check(hearingScoreValidationNotice.includes('기록 완료율·들림 응답 비율') && hearingScorePendingLabel.includes('산정 대기'), 'A record percentage must never be mapped into a hearing-score risk band.');
  const copy = [hearingDisclaimer, hearingCalibrationNotice, hearingCalibrationRequirements, hearingScoreDesignNotice, hearingScoreValidationNotice].join(' ');
  check(!/\bdb\b|데시벨/i.test(copy), 'Participant-facing descriptions must use playback-setting and output-verification wording, not sound units.');
  check(hearingAdvisoryNotice.includes('사용자 제공') && hearingAdvisoryNotice.includes('AI인공지능헬스케어사업화지원센터 조형호 센터장'), 'Advisory attribution must preserve the supplied institution, name and title.');
  check(hearingAdvisoryScopeNotice.includes('공식 승인·인증을 의미하지'), 'User-provided advisory history must not imply clinical certification.');
  const contrast = (luminance(theme.colors.hearingAccent) + 0.05) / (luminance(theme.colors.hearingSurface) + 0.05);
  check(contrast >= 4.5, 'White emphasis on the tinted hearing surface must meet the minimum text-contrast ratio.');
  return true;
}
