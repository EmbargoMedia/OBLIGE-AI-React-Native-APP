import React from 'react';
import {
  Document,
  Page,
  View,
  Text,
  Image,
  StyleSheet,
  Font,
  pdf,
} from '@react-pdf/renderer';
import { Language } from '../../types';
import { formatDate, formatMemoryWord } from '../../utils/localize';
import {
  INFANT_QUESTIONNAIRE_MAP,
  ADOLESCENT_QUESTIONNAIRE,
  ADULT_QUESTIONNAIRE,
} from '../../data/questionnaires';
import { localizeQuestionnaire, getOptionLabel } from '../../utils/localize';
import {
  ClinicalReportPdfProps,
  EDUCATION_EN_MAP,
  DEVICE_USAGE_EN_MAP,
  getFontsBaseUrl,
  localizeDemographicValue,
  localizeSurveyAnswer,
} from './reportHelpers';
import {
  exportRuntimeCacheSnapshot,
  importRuntimeCacheEntries,
  needsTranslation,
  translateBatch,
} from '../../lib/autoTranslate';

export type { ClinicalReportPdfProps };
export {
  EDUCATION_EN_MAP,
  DEVICE_USAGE_EN_MAP,
  getFontsBaseUrl,
  localizeDemographicValue,
  localizeSurveyAnswer,
};

let fontsRegistered = false;

export function ensurePdfFontsRegistered(customFontsDir?: string) {
  if (fontsRegistered) return;
  fontsRegistered = true;

  const baseDir = (customFontsDir || getFontsBaseUrl()).replace(/\/$/, '');
  const resolveFontPath = (fileName: string) => `${baseDir}/${fileName}`;

  Font.register({
    family: 'Pretendard',
    fonts: [
      { src: resolveFontPath('Pretendard-Regular.ttf'), fontWeight: 400 },
      { src: resolveFontPath('Pretendard-SemiBold.ttf'), fontWeight: 600 },
      { src: resolveFontPath('Pretendard-Bold.ttf'), fontWeight: 700 },
    ],
  });

  Font.register({
    family: 'ObligeUnicode',
    fonts: [
      { src: resolveFontPath('ArialUnicode.ttf'), fontWeight: 400 },
      { src: resolveFontPath('ArialUnicode.ttf'), fontWeight: 600 },
      { src: resolveFontPath('ArialUnicode.ttf'), fontWeight: 700 },
    ],
  });

  // Prevent mid-word English hyphenation and preserve clean word/phrase wrapping for CJK + Latin
  Font.registerHyphenationCallback((word) => {
    if (word.length > 36 && !word.includes(' ')) {
      return word.match(/.{1,18}/g) || [word];
    }
    return [word];
  });
}

export async function prewarmClinicalPdfFonts(customFontsDir?: string): Promise<void> {
  ensurePdfFontsRegistered(customFontsDir);
  await Promise.all([
    Font.load({ fontFamily: 'Pretendard', fontWeight: 400 }),
    Font.load({ fontFamily: 'Pretendard', fontWeight: 600 }),
    Font.load({ fontFamily: 'Pretendard', fontWeight: 700 }),
  ]);
}

interface PdfBadgeProps {
  label: string;
  bg: string;
  color: string;
  borderColor?: string;
  pill?: boolean;
  compact?: boolean;
}

/**
 * Reusable Yoga-Flexbox badge component.
 * Automatically computes glyph ascenders/descenders and box padding so text is always optically centered.
 */
const PdfBadge: React.FC<PdfBadgeProps> = ({
  label,
  bg,
  color,
  borderColor,
  pill = false,
  compact = false,
}) => (
  <View
    style={{
      backgroundColor: bg,
      borderWidth: borderColor ? 1 : 0,
      borderColor: borderColor || bg,
      borderRadius: pill ? 999 : 4,
      paddingHorizontal: pill ? 10 : compact ? 6 : 8,
      paddingVertical: pill ? 3.5 : compact ? 2.5 : 3,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      flexShrink: 0,
    }}
  >
    <Text
      style={{
        color,
        fontSize: compact ? 8.5 : 9,
        fontWeight: 700,
        textAlign: 'center',
        lineHeight: 1.15,
      }}
    >
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Pretendard',
    fontSize: 9.5,
    color: '#0f172a',
    backgroundColor: '#ffffff',
    paddingTop: 24,
    paddingBottom: 24,
    paddingHorizontal: 30,
    lineHeight: 1.35,
    flexDirection: 'column',
  },
  brandText: {
    fontSize: 9,
    fontWeight: 700,
    letterSpacing: 1.2,
    color: '#7e22ce',
    marginBottom: 2,
  },
  masthead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: '#0f172a',
    paddingBottom: 8,
    marginBottom: 10,
  },
  reportTitle: {
    fontSize: 14.5,
    fontWeight: 700,
    color: '#0f172a',
    lineHeight: 1.2,
  },
  reportSubtitle: {
    fontSize: 8.8,
    color: '#64748b',
    marginTop: 2,
  },
  metaRight: {
    alignItems: 'flex-end',
    fontSize: 8.8,
    color: '#475569',
    flexShrink: 0,
    marginLeft: 12,
  },
  // Demographics Table
  metaTable: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  metaRowLast: {
    flexDirection: 'row',
  },
  metaCellLabelLeft: {
    width: '18%',
    backgroundColor: '#f8fafc',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    justifyContent: 'center',
  },
  metaCellValueLeft: {
    width: '28%',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    justifyContent: 'center',
  },
  metaCellLabelRight: {
    width: '21%',
    backgroundColor: '#f8fafc',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    justifyContent: 'center',
  },
  metaCellValueRight: {
    width: '33%',
    paddingVertical: 5,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  metaLabelText: {
    fontSize: 9,
    fontWeight: 700,
    color: '#334155',
  },
  metaValueText: {
    fontSize: 9.5,
    color: '#0f172a',
  },
  metaValueStrong: {
    fontSize: 9.5,
    fontWeight: 700,
    color: '#0f172a',
  },
  // Section Titles
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    paddingBottom: 4,
    marginTop: 9,
    marginBottom: 7,
  },
  sectionBullet: {
    width: 7,
    height: 7,
    borderRadius: 1.5,
    backgroundColor: '#7e22ce',
    marginRight: 6,
  },
  sectionTitleText: {
    fontSize: 11.2,
    fontWeight: 700,
    color: '#0f172a',
  },
  // Scorecards & Grids
  twoColRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  threeColRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  // Frequency Table
  freqTable: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  freqRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  freqRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
  },
  freqRowLast: {
    flexDirection: 'row',
  },
  freqEarColHeader: {
    width: '17%',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqEarCol: {
    width: '17%',
    backgroundColor: '#f8fafc',
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqDataCol: {
    flex: 1,
    paddingVertical: 4.5,
    paddingHorizontal: 2,
    borderRightWidth: 1,
    borderRightColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freqDataColLast: {
    flex: 1,
    paddingVertical: 4.5,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // In-flow Fixed Running Footer
  footerSpacer: {
    flexGrow: 1,
  },
  footer: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#cbd5e1',
    paddingTop: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerText: {
    flex: 1,
    fontSize: 8.2,
    color: '#475569',
    textAlign: 'left',
  },
  footerTextStrong: {
    flex: 1,
    minHeight: 11,
    fontSize: 8.2,
    fontWeight: 700,
    color: '#334155',
    textAlign: 'right',
  },
});

export const ClinicalReportPdfDocument: React.FC<ClinicalReportPdfProps> = ({
  demographics,
  summary,
  soundResults,
  clockResult,
  patternResult,
  memoryResult,
  questionnaireAnswers = {},
  language = 'en',
  reportNo,
}) => {
  ensurePdfFontsRegistered();

  const activeLang: Language = language || demographics.language || 'en';
  const isKo = activeLang === 'ko';
  const reportLang: Language = activeLang;
  const usesUnicodeFont =
    activeLang === 'ja' || activeLang === 'zh' || activeLang === 'th' || activeLang === 'hi';

  const todayStr = formatDate(new Date(), reportLang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const resolvedReportNo =
    reportNo || `OBLIGE-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

  const rawStage =
    demographics.ageGroup === 'infant'
      ? INFANT_QUESTIONNAIRE_MAP[demographics.infantMonthStage] || INFANT_QUESTIONNAIRE_MAP['4-6']
      : demographics.ageGroup === 'adolescent'
      ? ADOLESCENT_QUESTIONNAIRE
      : ADULT_QUESTIONNAIRE;

  const localizedStage = localizeQuestionnaire(reportLang, rawStage);
  const questions = localizedStage.questions;

  const targetFrequencies: number[] = [500, 1000, 2000, 3000, 4000, 5000];
  const rightEarResults = soundResults.filter((r) => r.ear === 'right');
  const leftEarResults = soundResults.filter((r) => r.ear === 'left');

  const isPatternTested = patternResult != null;
  const patternScore = isPatternTested
    ? patternResult.totalScore ??
      (patternResult.roundScores
        ? patternResult.roundScores.filter(Boolean).length
        : summary.cognitive?.matrixReasoningScore ?? 0)
    : null;
  const patternPercentage =
    patternScore !== null ? Math.round((patternScore / 4) * 100) : null;

  const recalledList = memoryResult?.delayedRecalled ?? [];
  const targetWords =
    memoryResult?.wordsPresented && memoryResult.wordsPresented.length > 0
      ? memoryResult.wordsPresented
      : ['바나나 (과일)', '자전거 (탈것)', '우산 (소지품)'];
  const formattedRecalledWords = recalledList.map((w) => formatMemoryWord(w, activeLang));
  const formattedTargetWords = targetWords.map((w) => formatMemoryWord(w, activeLang));

  const effectiveBirthdate = demographics.birthdate || '1955-05-10';
  const birthParts = effectiveBirthdate.includes('-')
    ? effectiveBirthdate.split('-')
    : ['1955', '05', '10'];
  const birthYear = birthParts[0] || '1955';
  const birthMonth = birthParts[1] || '05';
  const birthDay = birthParts[2] || '10';

  const currentCalYear = new Date().getFullYear();
  const calculatedAge =
    birthYear && birthYear.length === 4 ? currentCalYear - parseInt(birthYear, 10) : null;

  const formattedDob = isKo
    ? `${birthYear}년 ${birthMonth}월 ${birthDay}일${calculatedAge !== null ? ` (만 ${calculatedAge}세)` : ''}`
    : `${birthYear}-${birthMonth}-${birthDay}${calculatedAge !== null ? ` (Age ${calculatedAge})` : ''}`;

  const genderLabel =
    demographics.gender === '남성' || demographics.gender === '여성'
      ? getOptionLabel(activeLang, demographics.gender)
      : demographics.gender;

  const ageGroupLabel =
    demographics.ageGroup === 'infant'
      ? isKo
        ? `영유아 (${demographics.infantMonthStage}개월)`
        : `Infant (${demographics.infantMonthStage} mos)`
      : demographics.ageGroup === 'adolescent'
      ? isKo
        ? '청소년 (만 13~18세)'
        : 'Adolescent (13–18 yrs)'
      : isKo
      ? '성인·노인 (만 19세 이상)'
      : 'Adult (19+ yrs)';

  const educationLabel = localizeDemographicValue(
    demographics.education,
    EDUCATION_EN_MAP,
    activeLang,
    '미기재',
    'Not recorded'
  );
  const hearingDeviceLabel = localizeDemographicValue(
    demographics.hearingDeviceUsage,
    DEVICE_USAGE_EN_MAP,
    activeLang,
    '사용한 적 없음',
    'Never used'
  );

  const dualRisk = summary.dualRisk;
  const soundMetrics = summary.soundScreening;
  const cogMetrics = summary.cognitive;
  const hearingQ = summary.hearingQuestionnaire;

  const riskBorderHex =
    dualRisk?.riskColor === 'rose'
      ? '#f43f5e'
      : dualRisk?.riskColor === 'amber'
      ? '#f59e0b'
      : dualRisk?.riskColor === 'indigo'
      ? '#6366f1'
      : dualRisk?.riskColor === 'slate'
      ? '#cbd5e1'
      : '#10b981';

  const riskBadgeBgHex =
    dualRisk?.riskColor === 'rose'
      ? '#e11d48'
      : dualRisk?.riskColor === 'amber'
      ? '#d97706'
      : dualRisk?.riskColor === 'indigo'
      ? '#4f46e5'
      : dualRisk?.riskColor === 'slate'
      ? '#475569'
      : '#059669';

  const riskAccentHex =
    dualRisk?.riskColor === 'rose'
      ? '#be123c'
      : dualRisk?.riskColor === 'amber'
      ? '#b45309'
      : dualRisk?.riskColor === 'indigo'
      ? '#4338ca'
      : dualRisk?.riskColor === 'slate'
      ? '#475569'
      : '#047857';

  const actionPlanList = isKo
    ? dualRisk?.clinicalActionPlanKo ?? []
    : dualRisk?.clinicalActionPlanEn ?? [];

  const answeredEntries = questions.filter((q) => questionnaireAnswers[q.id] !== undefined);
  const participantDisplayName =
    demographics.name || (isKo ? '익명 (미기재)' : 'Anonymous');

  return (
    <Document
      title={`OBLIGE_AI_Report_${demographics.name || 'Participant'}`}
      author="OBLIGE AI Healthcare Platform · Embargo Media Inc."
      subject="Comprehensive Hearing & Cognitive Screening Report"
    >
      <Page
        size="A4"
        style={[
          styles.page,
          usesUnicodeFont ? { fontFamily: 'ObligeUnicode' } : {},
        ]}
        wrap
      >
        {/* Page 1 Primary Clinical Masthead */}
        <View style={styles.masthead} wrap={false}>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandText}>OBLIGE AI HEALTHCARE</Text>
            <Text style={styles.reportTitle}>
              {isKo
                ? '종합 청각 & 인지케어 선별검사 결과 리포트'
                : 'Comprehensive Hearing & Cognitive Screening Report'}
            </Text>
            <Text style={styles.reportSubtitle}>
              {isKo
                ? '임상 선별 평가 요약 리포트 · 엠바고미디어'
                : 'Encounter Screening Assessment Summary · Embargo Media Inc.'}
            </Text>
          </View>
          <View style={styles.metaRight}>
            <Text>
              <Text style={{ fontWeight: 700, color: '#0f172a' }}>
                {isKo ? '검사 일시: ' : 'Date: '}
              </Text>
              {todayStr}
            </Text>
            <Text style={{ marginTop: 1.5, fontSize: 8.2 }}>
              {isKo ? '문서번호: ' : 'Report ID: '}
              {resolvedReportNo}
            </Text>
          </View>
        </View>

        {/* Participant Demographics Table */}
        <View style={styles.metaTable} wrap={false}>
          <View style={styles.metaRow}>
            <View style={styles.metaCellLabelLeft}>
              <Text style={styles.metaLabelText}>{isKo ? '수검자 성명' : 'Participant'}</Text>
            </View>
            <View style={styles.metaCellValueLeft}>
              <Text style={styles.metaValueStrong}>{participantDisplayName}</Text>
            </View>
            <View style={styles.metaCellLabelRight}>
              <Text style={styles.metaLabelText}>
                {isKo ? '성별 / 생년월일' : 'Gender / Birthdate'}
              </Text>
            </View>
            <View style={styles.metaCellValueRight}>
              <Text style={styles.metaValueText}>
                <Text style={styles.metaValueStrong}>{genderLabel}</Text> / {formattedDob}
              </Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaCellLabelLeft}>
              <Text style={styles.metaLabelText}>{isKo ? '연령군 분류' : 'Age Group'}</Text>
            </View>
            <View style={styles.metaCellValueLeft}>
              <Text style={styles.metaValueText}>{ageGroupLabel}</Text>
            </View>
            <View style={styles.metaCellLabelRight}>
              <Text style={styles.metaLabelText}>{isKo ? '최종 학력' : 'Education'}</Text>
            </View>
            <View style={styles.metaCellValueRight}>
              <Text style={styles.metaValueText}>{educationLabel}</Text>
            </View>
          </View>

          <View style={styles.metaRowLast}>
            <View style={styles.metaCellLabelLeft}>
              <Text style={styles.metaLabelText}>
                {isKo ? '보청기 착용 여부' : 'Hearing Device'}
              </Text>
            </View>
            <View style={styles.metaCellValueLeft}>
              <Text style={styles.metaValueText}>{hearingDeviceLabel}</Text>
            </View>
            <View style={styles.metaCellLabelRight}>
              <Text style={styles.metaLabelText}>{isKo ? '검사 언어' : 'Language'}</Text>
            </View>
            <View style={styles.metaCellValueRight}>
              <Text style={styles.metaValueText}>{activeLang.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {/* Lancet Commission 2024 Dual Sensory-Cognitive Risk Card (White Background) */}
        <View
          wrap={false}
          style={{
            backgroundColor: '#ffffff',
            borderWidth: 1.5,
            borderColor: riskBorderHex,
            borderRadius: 8,
            paddingVertical: 10,
            paddingHorizontal: 13,
            marginBottom: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 4,
            }}
          >
            <Text
              style={{
                fontSize: 8.5,
                fontWeight: 700,
                letterSpacing: 0.4,
                color: riskAccentHex,
                textTransform: 'uppercase',
                flex: 1,
                marginRight: 8,
              }}
            >
              {isKo
                ? '란셋 위원회 (The Lancet Commission 2024) 청각-인지 복합 위험 계층화'
                : 'The Lancet Commission 2024 Dual Sensory-Cognitive Stratification'}
            </Text>
            <PdfBadge
              pill
              bg={riskBadgeBgHex}
              color="#ffffff"
              label={dualRisk?.riskTier ?? 'Screening Standard'}
            />
          </View>

          <Text
            style={{
              fontSize: 12.2,
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: 3,
            }}
          >
            {isKo ? dualRisk?.riskTierKo ?? '' : dualRisk?.riskTierEn ?? ''}
          </Text>

          <Text
            style={{
              fontSize: 9.3,
              color: '#334155',
              lineHeight: 1.42,
            }}
          >
            {isKo
              ? dualRisk?.lancetCommissionInsightKo ?? ''
              : dualRisk?.lancetCommissionInsightEn ?? ''}
          </Text>

          {actionPlanList.length > 0 && (
            <View
              style={{
                marginTop: 7,
                paddingTop: 6,
                borderTopWidth: 1,
                borderTopColor: '#f1f5f9',
                gap: 4,
              }}
            >
              <Text style={{ fontSize: 8.8, fontWeight: 700, color: '#0f172a', marginBottom: 1 }}>
                {isKo
                  ? '권고 임상 중재 프로토콜:'
                  : 'Recommended Clinical Protocol:'}
              </Text>
              {actionPlanList.map((action, idx) => (
                <View
                  key={idx}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    backgroundColor: '#f8fafc',
                    borderWidth: 1,
                    borderColor: '#e2e8f0',
                    borderRadius: 5,
                    paddingVertical: 4,
                    paddingHorizontal: 7,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 8.5,
                      fontWeight: 700,
                      color: '#7e22ce',
                      marginRight: 5,
                    }}
                  >
                    ✓
                  </Text>
                  <Text style={{ fontSize: 8.7, color: '#1e293b', flex: 1, lineHeight: 1.35 }}>
                    {action}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* ==================== 1. HEARING HEALTH RECORDS ==================== */}
        <View wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBullet} />
            <Text style={styles.sectionTitleText}>
              {isKo
                ? '1. 청각 건강 선별 검사 기록'
                : '1. Hearing Health Screening Records'}
            </Text>
          </View>

          {/* WHO 2021 PTA-4 & HHIE Scorecard */}
          <View style={styles.twoColRow}>
            <View
              style={{
                flex: 1,
                backgroundColor: '#faf5ff',
                borderWidth: 1,
                borderColor: '#e9d5ff',
                borderRadius: 6,
                padding: 8,
              }}
            >
              <Text style={{ fontSize: 9, fontWeight: 700, color: '#6b21a8' }}>
                {isKo ? 'WHO 2021 순음평균 (PTA-4)' : 'WHO 2021 Better-Ear PTA-4'}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: 700, color: '#3b0764', marginTop: 2 }}>
                {soundMetrics?.betterEarPta4 !== null && soundMetrics?.betterEarPta4 !== undefined
                  ? `${soundMetrics.betterEarPta4} dB HL`
                  : isKo
                  ? '미실시'
                  : 'Not tested'}{' '}
                <Text style={{ fontSize: 9, fontWeight: 600, color: '#7e22ce' }}>
                  ({isKo ? soundMetrics?.whoClassificationKo ?? '' : soundMetrics?.whoClassificationEn ?? ''})
                </Text>
              </Text>
              <Text style={{ fontSize: 8.8, color: '#475569', marginTop: 2 }}>
                {soundMetrics?.isTested
                  ? `${isKo ? '좌' : 'L'}: ${soundMetrics.leftPta4 !== null ? `${soundMetrics.leftPta4} dB` : '—'} / ${isKo ? '우' : 'R'}: ${soundMetrics.rightPta4 !== null ? `${soundMetrics.rightPta4} dB` : '—'} • ${
                      soundMetrics.asymmetryDb === null
                        ? isKo
                          ? '단측 측정'
                          : 'Single ear tested'
                        : soundMetrics.isAsymmetric
                        ? isKo
                          ? '[!] 15dB 이상 비대칭'
                          : '[!] Asymmetric (>=15 dB)'
                        : isKo
                        ? '대칭'
                        : 'Symmetric'
                    }`
                  : isKo
                  ? '좌: — / 우: — • 순음 반응 미기록'
                  : 'L: — / R: — • No pure-tone trials recorded'}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: '#f8fafc',
                borderWidth: 1,
                borderColor: '#e2e8f0',
                borderRadius: 6,
                padding: 8,
                justifyContent: 'space-between',
              }}
            >
              <View>
                <Text style={{ fontSize: 9, fontWeight: 700, color: '#475569' }}>
                  {isKo ? 'K-HHIE 청각장애 지수' : 'HHIE Perceived Handicap'}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', marginTop: 2 }}>
                  {hearingQ?.hasResponses
                    ? `${hearingQ.percentageScore}%`
                    : isKo
                    ? '미실시'
                    : 'Not tested'}{' '}
                  <Text style={{ fontSize: 9, fontWeight: 600, color: '#64748b' }}>
                    ({isKo ? hearingQ?.handicapLabelKo ?? '' : hearingQ?.handicapLabelEn ?? ''})
                  </Text>
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 2,
                }}
              >
                <Text style={{ fontSize: 8.8, color: '#475569' }}>ASHA Protocol:</Text>
                <PdfBadge
                  compact
                  bg={
                    soundMetrics?.ashaScreeningStatus === 'Pass'
                      ? '#dcfce7'
                      : soundMetrics?.ashaScreeningStatus === 'Refer'
                      ? '#fef3c7'
                      : '#f1f5f9'
                  }
                  borderColor={
                    soundMetrics?.ashaScreeningStatus === 'Pass'
                      ? '#bbf7d0'
                      : soundMetrics?.ashaScreeningStatus === 'Refer'
                      ? '#fde68a'
                      : '#cbd5e1'
                  }
                  color={
                    soundMetrics?.ashaScreeningStatus === 'Pass'
                      ? '#15803d'
                      : soundMetrics?.ashaScreeningStatus === 'Refer'
                      ? '#92400e'
                      : '#475569'
                  }
                  label={soundMetrics?.ashaScreeningStatus ?? 'Incomplete'}
                />
              </View>
            </View>
          </View>

          {/* Survey Header Bar */}
          <View
            style={{
              backgroundColor: '#faf5ff',
              borderWidth: 1,
              borderColor: '#e9d5ff',
              borderRadius: 6,
              paddingVertical: 6,
              paddingHorizontal: 10,
              marginBottom: 5,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#581c87',
                flex: 1,
                marginRight: 8,
              }}
            >
              {isKo ? '표준 문진: ' : 'Survey: '}
              {localizedStage.title}
            </Text>
            <PdfBadge
              bg="#ffffff"
              borderColor="#d8b4fe"
              color="#6b21a8"
              label={
                isKo
                  ? `응답 완료: ${summary.questionnaireTotalAnswered} / ${questions.length} 문항`
                  : `Completed: ${summary.questionnaireTotalAnswered} / ${questions.length} Items`
              }
            />
          </View>
        </View>

        {/* Questionnaire Captured Items (flows automatically across pages if extensive) */}
        {answeredEntries.length > 0 ? (
          <View
            style={{
              borderWidth: 1,
              borderColor: '#e2e8f0',
              borderRadius: 4,
              overflow: 'hidden',
              marginBottom: 8,
            }}
          >
            {answeredEntries.map((q, idx) => {
              const isLast = idx === answeredEntries.length - 1;
              return (
                <View
                  key={q.id}
                  wrap={false}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: '#e2e8f0',
                  }}
                >
                  <View style={{ flex: 1, paddingVertical: 4, paddingHorizontal: 8 }}>
                    <Text style={{ fontSize: 8.8, color: '#334155', lineHeight: 1.3 }}>
                      {q.id}. {q.text}
                    </Text>
                  </View>
                  <View
                    style={{
                      width: 96,
                      backgroundColor: '#faf5ff',
                      borderLeftWidth: 1,
                      borderLeftColor: '#e2e8f0',
                      paddingVertical: 4,
                      paddingHorizontal: 6,
                      alignItems: 'center',
                      justifyContent: 'center',
                      alignSelf: 'stretch',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 8.8,
                        fontWeight: 700,
                        color: '#6b21a8',
                        textAlign: 'center',
                      }}
                    >
                      {localizeSurveyAnswer(questionnaireAnswers[q.id], activeLang)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={{ fontSize: 9, color: '#64748b', marginBottom: 7 }}>
            {isKo
              ? `기록된 설문 응답: ${summary.questionnaireTotalAnswered}건 완료`
              : `Questionnaire responses captured: ${summary.questionnaireTotalAnswered}`}
          </Text>
        )}

        {/* Sound Perception Pure-Tone Table */}
        <View wrap={false} style={{ marginBottom: 6 }}>
          <Text style={{ fontSize: 10, fontWeight: 700, color: '#0f172a' }}>
            {isKo
              ? '소리 인지 선별 반응 테스트 (퓨어톤 500Hz ~ 5,000Hz)'
              : 'Sound Perception Reference Test (Pure tone 500Hz ~ 5,000Hz)'}
          </Text>

          <View style={styles.freqTable}>
            {/* Header Row */}
            <View style={styles.freqRowHeader}>
              <View style={styles.freqEarColHeader}>
                <Text style={{ fontSize: 9, fontWeight: 700, color: '#1e293b' }}>
                  {isKo ? '귀 구분' : 'Ear'}
                </Text>
              </View>
              {targetFrequencies.map((freq, idx) => (
                <View
                  key={freq}
                  style={
                    idx === targetFrequencies.length - 1
                      ? styles.freqDataColLast
                      : styles.freqDataCol
                  }
                >
                  <Text style={{ fontSize: 9, fontWeight: 700, color: '#1e293b' }}>
                    {freq >= 1000 ? `${freq / 1000}kHz` : `${freq}Hz`}
                  </Text>
                </View>
              ))}
            </View>

            {/* Right Ear Row */}
            <View style={styles.freqRow}>
              <View style={styles.freqEarCol}>
                <Text style={{ fontSize: 9, fontWeight: 700, color: '#0f172a' }}>
                  {isKo ? '우측 귀' : 'Right Ear'}
                </Text>
              </View>
              {targetFrequencies.map((freq, idx) => {
                const res = rightEarResults.find((r) => r.frequency === freq);
                const heard = res ? res.heard : soundResults.length > 0;
                return (
                  <View
                    key={freq}
                    style={
                      idx === targetFrequencies.length - 1
                        ? styles.freqDataColLast
                        : styles.freqDataCol
                    }
                  >
                    {res ? (
                      <PdfBadge
                        compact
                        bg={heard ? '#dcfce7' : '#ffedd5'}
                        borderColor={heard ? '#bbf7d0' : '#fed7aa'}
                        color={heard ? '#15803d' : '#9a3412'}
                        label={
                          heard
                            ? isKo
                              ? '인지(O)'
                              : 'Heard (O)'
                            : isKo
                            ? '미흡(X)'
                            : 'Missed (X)'
                        }
                      />
                    ) : (
                      <Text style={{ fontSize: 9.5, color: '#94a3b8' }}>-</Text>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Left Ear Row */}
            <View style={styles.freqRowLast}>
              <View style={styles.freqEarCol}>
                <Text style={{ fontSize: 9, fontWeight: 700, color: '#0f172a' }}>
                  {isKo ? '좌측 귀' : 'Left Ear'}
                </Text>
              </View>
              {targetFrequencies.map((freq, idx) => {
                const res = leftEarResults.find((r) => r.frequency === freq);
                const heard = res ? res.heard : soundResults.length > 0;
                return (
                  <View
                    key={freq}
                    style={
                      idx === targetFrequencies.length - 1
                        ? styles.freqDataColLast
                        : styles.freqDataCol
                    }
                  >
                    {res ? (
                      <PdfBadge
                        compact
                        bg={heard ? '#dcfce7' : '#ffedd5'}
                        borderColor={heard ? '#bbf7d0' : '#fed7aa'}
                        color={heard ? '#15803d' : '#9a3412'}
                        label={
                          heard
                            ? isKo
                              ? '인지(O)'
                              : 'Heard (O)'
                            : isKo
                            ? '미흡(X)'
                            : 'Missed (X)'
                        }
                      />
                    ) : (
                      <Text style={{ fontSize: 9.5, color: '#94a3b8' }}>-</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          <Text style={{ fontSize: 8.2, color: '#64748b', marginTop: 4, lineHeight: 1.35 }}>
            *{' '}
            {isKo
              ? '본 소리 반응 데이터는 일반 소비자 음향 기기 환경에서의 선별 반응 지표이며, 정밀 순음청력검사(PTA) 역치(dB HL)와 구분됩니다.'
              : 'Sound perception records are screening responses collected on consumer audio hardware and are distinct from clinical Pure Tone Audiometry (PTA) thresholds (dB HL).'}
          </Text>
        </View>

        {/* ==================== 2. NEUROCOGNITIVE SCREENING RECORDS ==================== */}
        <View wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBullet} />
            <Text style={styles.sectionTitleText}>
              {isKo
                ? '2. 신경인지기능 선별 과제 기록'
                : '2. Neurocognitive Screening Records'}
            </Text>
          </View>

          {/* Mini-Cog Standard Scorecard */}
          <View
            style={{
              backgroundColor: '#eef2ff',
              borderWidth: 1,
              borderColor: '#c7d2fe',
              borderRadius: 6,
              paddingVertical: 7,
              paddingHorizontal: 11,
              marginBottom: 8,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ fontSize: 9.8, fontWeight: 700, color: '#3730a3' }}>
                {isKo ? 'Mini-Cog© 표준 인지 총점: ' : 'Mini-Cog Standard Score: '}
                <Text style={{ fontSize: 11.5, fontWeight: 700, color: '#1e1b4b' }}>
                  {cogMetrics?.miniCog.totalScore !== null &&
                  cogMetrics?.miniCog.totalScore !== undefined
                    ? `${cogMetrics.miniCog.totalScore} / 5`
                    : cogMetrics?.miniCog.isTested
                    ? isKo
                      ? '부분 완료'
                      : 'Incomplete'
                    : isKo
                    ? '미실시'
                    : 'Not tested'}
                </Text>{' '}
                <Text style={{ fontSize: 9, fontWeight: 600, color: '#4f46e5' }}>
                  ({isKo ? '지연회상' : 'Recall'}:{' '}
                  {cogMetrics?.miniCog.wordRecallScore !== null &&
                  cogMetrics?.miniCog.wordRecallScore !== undefined
                    ? `${cogMetrics.miniCog.wordRecallScore}/3`
                    : isKo
                    ? '미실시'
                    : 'Not tested'}
                  , {isKo ? '시계그리기' : 'CDT'}:{' '}
                  {cogMetrics?.miniCog.clockScore !== null &&
                  cogMetrics?.miniCog.clockScore !== undefined
                    ? `${cogMetrics.miniCog.clockScore}/2`
                    : isKo
                    ? '미실시'
                    : 'Not tested'}
                  )
                </Text>
              </Text>
            </View>
            <PdfBadge
              bg={
                !cogMetrics?.miniCog.isComplete
                  ? '#f1f5f9'
                  : cogMetrics?.miniCog.isPositiveScreen
                  ? '#fee2e2'
                  : '#d1fae5'
              }
              borderColor={
                !cogMetrics?.miniCog.isComplete
                  ? '#cbd5e1'
                  : cogMetrics?.miniCog.isPositiveScreen
                  ? '#fca5a5'
                  : '#a7f3d0'
              }
              color={
                !cogMetrics?.miniCog.isComplete
                  ? '#475569'
                  : cogMetrics?.miniCog.isPositiveScreen
                  ? '#991b1b'
                  : '#065f46'
              }
              label={
                isKo
                  ? cogMetrics?.miniCog.statusKo ?? '검사 미실시'
                  : cogMetrics?.miniCog.statusEn ?? 'Not Tested'
              }
            />
          </View>

          {/* 2-Column Cognitive Task Cards */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {/* Clock Drawing Card */}
            <View
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#cbd5e1',
                borderRadius: 8,
                padding: 10,
                backgroundColor: '#ffffff',
                justifyContent: 'space-between',
              }}
            >
              <View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#0f172a',
                      flex: 1,
                      marginRight: 6,
                    }}
                  >
                    {isKo ? '시계 그리기 과제 (Mini-Cog)' : 'Clock Drawing Task (Mini-Cog)'}
                  </Text>
                  <PdfBadge
                    compact
                    bg="#e0e7ff"
                    borderColor="#c7d2fe"
                    color="#4338ca"
                    label={
                      clockResult
                        ? isKo
                          ? '수검 기록 완료'
                          : 'Recorded'
                        : isKo
                        ? '미실시'
                        : 'Not captured'
                    }
                  />
                </View>

                {clockResult?.canvasDataUrl ? (
                  <View style={{ alignItems: 'center', marginVertical: 4 }}>
                    <Image
                      src={clockResult.canvasDataUrl}
                      style={{
                        width: 105,
                        height: 105,
                        objectFit: 'contain',
                        borderWidth: 1,
                        borderColor: '#cbd5e1',
                        borderRadius: 6,
                        backgroundColor: '#ffffff',
                      }}
                    />
                    <Text style={{ fontSize: 8.2, color: '#64748b', marginTop: 3 }}>
                      {isKo ? '수검자 직접 드로잉 캡처본' : 'Participant drawing capture'}
                    </Text>
                  </View>
                ) : (
                  <View
                    style={{
                      paddingVertical: 22,
                      paddingHorizontal: 10,
                      backgroundColor: '#f8fafc',
                      borderWidth: 1,
                      borderStyle: 'dashed',
                      borderColor: '#cbd5e1',
                      borderRadius: 6,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 6,
                    }}
                  >
                    <Text style={{ fontSize: 9, color: '#94a3b8' }}>
                      {isKo ? '시계 그리기 캔버스 이미지 미기록' : 'Clock canvas not recorded'}
                    </Text>
                  </View>
                )}

                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    paddingTop: 5,
                    gap: 2.5,
                  }}
                >
                  <Text style={{ fontSize: 8.8, color: '#475569' }}>
                    • {isKo ? '숫자 1~12 완전성: ' : 'Numbers 1–12 complete: '}
                    <Text style={{ fontWeight: 700, color: '#1e293b' }}>
                      {clockResult
                        ? clockResult.hasAllNumbers
                          ? isKo
                            ? '✓ 충족'
                            : '✓ Met'
                          : isKo
                          ? '미흡 (누락 확인)'
                          : 'Not Met (Incomplete)'
                        : isKo
                        ? '미실시'
                        : 'Not tested'}
                    </Text>
                  </Text>
                  <Text style={{ fontSize: 8.8, color: '#475569' }}>
                    • {isKo ? '숫자 시계방향 순서: ' : 'Clockwise sequence: '}
                    <Text style={{ fontWeight: 700, color: '#1e293b' }}>
                      {clockResult
                        ? clockResult.isClockwise
                          ? isKo
                            ? '✓ 충족'
                            : '✓ Met'
                          : isKo
                          ? '미흡 (순서 편향)'
                          : 'Not Met (Asymmetry)'
                        : isKo
                        ? '미실시'
                        : 'Not tested'}
                    </Text>
                  </Text>
                  <Text style={{ fontSize: 8.8, color: '#475569' }}>
                    • {isKo ? '12·3·6·9 위치 정확도: ' : 'Positions 12, 3, 6, 9 accurate: '}
                    <Text style={{ fontWeight: 700, color: '#1e293b' }}>
                      {clockResult
                        ? clockResult.isPositionsAccurate
                          ? isKo
                            ? '✓ 충족'
                            : '✓ Met'
                          : isKo
                          ? '미흡 (앵커 누락)'
                          : 'Not Met (Missing)'
                        : isKo
                        ? '미실시'
                        : 'Not tested'}
                    </Text>
                  </Text>
                  <Text style={{ fontSize: 8.8, color: '#475569' }}>
                    • {isKo ? '11시 10분 바늘 표현: ' : 'Hands showing 11:10: '}
                    <Text style={{ fontWeight: 700, color: '#1e293b' }}>
                      {clockResult
                        ? clockResult.isHandsCorrect
                          ? isKo
                            ? '✓ 충족'
                            : '✓ Met'
                          : isKo
                          ? '미흡 (지시 미흡)'
                          : 'Not Met (Hands off)'
                        : isKo
                        ? '미실시'
                        : 'Not tested'}
                    </Text>
                  </Text>
                </View>
              </View>

              <View
                style={{
                  marginTop: 6,
                  paddingTop: 5,
                  borderTopWidth: 1,
                  borderStyle: 'dashed',
                  borderTopColor: '#e2e8f0',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 9, fontWeight: 700, color: '#0f172a' }}>
                  • {isKo ? 'dCDT 채점 결과:' : 'Mini-Cog CDT Result:'}
                </Text>
                <PdfBadge
                  compact
                  bg={
                    !clockResult
                      ? '#f1f5f9'
                      : clockResult.score === 2
                      ? '#dcfce7'
                      : '#fee2e2'
                  }
                  borderColor={
                    !clockResult
                      ? '#cbd5e1'
                      : clockResult.score === 2
                      ? '#bbf7d0'
                      : '#fca5a5'
                  }
                  color={
                    !clockResult
                      ? '#475569'
                      : clockResult.score === 2
                      ? '#15803d'
                      : '#b91c1c'
                  }
                  label={
                    clockResult
                      ? clockResult.score === 2
                        ? isKo
                          ? '2점 만점 (정상)'
                          : '2/2 (Normal Clock)'
                        : isKo
                        ? '0점 (선별 양성)'
                        : '0/2 (Abnormal Clock)'
                      : isKo
                      ? '미실시'
                      : 'Not completed'
                  }
                />
              </View>
            </View>

            {/* Pattern & Memory Card */}
            <View
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#cbd5e1',
                borderRadius: 8,
                padding: 10,
                backgroundColor: '#ffffff',
                justifyContent: 'space-between',
              }}
            >
              <View>
                {/* Visual Pattern Matrix */}
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: '#0f172a',
                      flex: 1,
                      marginRight: 6,
                    }}
                  >
                    {isKo ? '시각 패턴 매트릭스 과제' : 'Visual Pattern Matrix'}
                  </Text>
                  <PdfBadge
                    compact
                    bg={patternScore !== null ? '#e0e7ff' : '#f1f5f9'}
                    borderColor={patternScore !== null ? '#c7d2fe' : '#cbd5e1'}
                    color={patternScore !== null ? '#4338ca' : '#475569'}
                    label={
                      patternScore !== null
                        ? `${patternScore} / 4 (${patternPercentage}%)`
                        : isKo
                        ? '미실시'
                        : 'Not captured'
                    }
                  />
                </View>
                <Text style={{ fontSize: 9, color: '#475569', lineHeight: 1.4 }}>
                  {isKo ? '도형 매트릭스 4문항 추론: ' : 'Matrix reasoning task: '}
                  {patternScore !== null ? (
                    <>
                      <Text style={{ fontWeight: 700, color: '#0f172a' }}>
                        {isKo
                          ? `${patternScore} / 4문항 정답 (${patternPercentage}%)`
                          : `${patternScore} / 4 correct (${patternPercentage}%)`}
                      </Text>{' '}
                      •{' '}
                      {isKo
                        ? cogMetrics?.matrixReasoningLabelKo || '추상 규칙 추론'
                        : cogMetrics?.matrixReasoningLabelEn || 'Abstract Reasoning'}
                    </>
                  ) : (
                    <Text style={{ fontWeight: 700, color: '#64748b' }}>
                      {isKo ? '미실시' : 'Not completed'}
                    </Text>
                  )}
                </Text>

                {/* Delayed Word Recall */}
                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    marginTop: 9,
                    paddingTop: 9,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: 4,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: '#0f172a',
                        flex: 1,
                        marginRight: 6,
                      }}
                    >
                      {isKo ? '단어 지연 회상' : 'Delayed Word Recall'}
                    </Text>
                    <PdfBadge
                      compact
                      bg={memoryResult ? '#e0e7ff' : '#f1f5f9'}
                      borderColor={memoryResult ? '#c7d2fe' : '#cbd5e1'}
                      color={memoryResult ? '#4338ca' : '#475569'}
                      label={
                        memoryResult
                          ? `${memoryResult.score} / 3 ${isKo ? '회상' : 'Recalled'}`
                          : isKo
                          ? '미실시'
                          : 'Not captured'
                      }
                    />
                  </View>

                  <Text style={{ fontSize: 9, color: '#475569', lineHeight: 1.42 }}>
                    <Text style={{ fontWeight: 700, color: '#1e293b' }}>
                      {isKo ? '수검자 실제 회상 단어: ' : 'User Recalled Words: '}
                    </Text>
                    <Text style={{ fontWeight: 700, color: '#4338ca' }}>
                      {formattedRecalledWords.length > 0
                        ? formattedRecalledWords.join(', ')
                        : memoryResult
                        ? isKo
                          ? '회상 단어 없음 (0개)'
                          : 'None (0 words)'
                        : isKo
                        ? '미실시'
                        : 'Not completed'}
                    </Text>
                  </Text>

                  <Text style={{ fontSize: 8.2, color: '#64748b', marginTop: 3, lineHeight: 1.35 }}>
                    {isKo ? '초기 제시 단어: ' : 'Target stimulus words: '}
                    {formattedTargetWords.join(', ')} (
                    {isKo ? '간섭 과제 후 지연 회상' : 'Delayed recall after interference'})
                  </Text>
                </View>
              </View>

              <View
                style={{
                  backgroundColor: '#eef2ff',
                  borderWidth: 1,
                  borderColor: '#e0e7ff',
                  borderRadius: 5,
                  paddingVertical: 5,
                  paddingHorizontal: 7,
                  marginTop: 8,
                }}
              >
                <Text style={{ fontSize: 8.2, color: '#3730a3', lineHeight: 1.35 }}>
                  *{' '}
                  {isKo
                    ? '인지 스크리닝은 청각 평가와 독립된 신경인지 참고 지표입니다.'
                    : 'Cognitive task indicators remain separate neurocognitive reference metrics.'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ==================== 3. CLINICAL GUIDANCE & DISCLAIMER ==================== */}
        <View wrap={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionBullet} />
            <Text style={styles.sectionTitleText}>
              {isKo
                ? '3. 전문의 권고 및 사후관리 가이드'
                : '3. Clinical Guidance & Recommendations'}
            </Text>
          </View>

          <View style={styles.threeColRow}>
            <View
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                backgroundColor: '#f8fafc',
                borderRadius: 6,
                padding: 8,
              }}
            >
              <Text style={{ fontSize: 9.2, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                {isKo ? '1. 기본 조건 확인' : '1. Validate Conditions'}
              </Text>
              <Text style={{ fontSize: 8.5, color: '#475569', lineHeight: 1.38 }}>
                {isKo
                  ? '수검자 본인 확인, 검사 환경(소음 배제), 보조기구 착용 여부를 확인합니다.'
                  : 'Confirm identity, testing environment (noise minimization), and device accommodations.'}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                backgroundColor: '#f8fafc',
                borderRadius: 6,
                padding: 8,
              }}
            >
              <Text style={{ fontSize: 9.2, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                {isKo ? '2. 공인 도구 정밀 평가' : '2. In-Depth Evaluation'}
              </Text>
              <Text style={{ fontSize: 8.5, color: '#475569', lineHeight: 1.38 }}>
                {isKo
                  ? 'SSQ-12, 시계 그리기 표준 채점, 공인 MoCA 등 독립적 임상 평가 체계를 적용합니다.'
                  : 'Apply approved clinical instruments (SSQ-12, clock scoring, MoCA) when indicated.'}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#e2e8f0',
                backgroundColor: '#f8fafc',
                borderRadius: 6,
                padding: 8,
              }}
            >
              <Text style={{ fontSize: 9.2, fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>
                {isKo ? '3. 이비인후과 전문의 상담' : '3. Specialist Consultation'}
              </Text>
              <Text style={{ fontSize: 8.5, color: '#475569', lineHeight: 1.38 }}>
                {isKo
                  ? '특정 주파수 청취 저하나 대화 피로감 지속 시 이비인후과 정밀 청력검사를 권장합니다.'
                  : 'If persistent listening fatigue or frequency-specific deficits occur, consult an ENT or audiologist.'}
              </Text>
            </View>
          </View>

          {/* Legal & Clinical Disclaimer */}
          <View
            style={{
              marginTop: 9,
              backgroundColor: '#fffbeb',
              borderWidth: 1,
              borderColor: '#fde68a',
              borderRadius: 6,
              paddingVertical: 7,
              paddingHorizontal: 10,
            }}
          >
            <Text style={{ fontSize: 8.8, fontWeight: 700, color: '#78350f', marginBottom: 2 }}>
              {isKo
                ? '선별 검사의 법적 및 임상적 한계 안내 (필독):'
                : 'Legal & Clinical Screening Disclaimer:'}
            </Text>
            <Text style={{ fontSize: 8.3, color: '#78350f', lineHeight: 1.38 }}>
              {isKo
                ? '본 서비스는 질병의 진단, 치료, 처방을 목적으로 하는 의료기기가 아니며, 일상적 웰니스 자가점검 및 선별을 위한 보조 참고 도구입니다. 정확한 청력 및 인지 상태 진단은 반드시 전문 의료기관(이비인후과 및 신경과 등)의 진료를 받으시기 바랍니다.'
                : 'This digital screening assessment is an informational self-check tool and does not constitute medical diagnosis, treatment, or prescription. Please consult qualified healthcare providers (ENT specialists, audiologists, or neurologists) for clinical evaluations.'}
            </Text>
          </View>
        </View>

        {/* Automatic Fixed Running Footer at Bottom of Every Page */}
        <View style={styles.footerSpacer} fixed />
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            {isKo
              ? '© 엠바고미디어 (EMBARGO MEDIA). 모든 권리 보유.'
              : 'Copyright © EMBARGO MEDIA Inc, All rights reserved.'}
          </Text>
          <Text style={styles.footerTextStrong}>
            {isKo ? 'OBLIGE AI 헬스케어 플랫폼' : 'OBLIGE AI Healthcare Platform'}  •  {resolvedReportNo}
          </Text>
        </View>
      </Page>
    </Document>
  );
};

const MULTI_SCRIPT_UNICODE_RE = /[\u3040-\u30FF\u4E00-\u9FFF\u0E00-\u0E7F\u0900-\u097F]/;

function cloneElementWithChildren(
  node: React.ReactElement,
  extraProps: Record<string, unknown> | undefined,
  nextChildren: React.ReactNode
): React.ReactElement {
  if (Array.isArray(nextChildren)) {
    return React.cloneElement(node, extraProps, ...nextChildren);
  }
  return React.cloneElement(node, extraProps, nextChildren);
}

function expandAndCollectPdfStrings(
  node: React.ReactNode,
  activeLang: Language,
  protectedExactSet: Set<string>,
  bucket: Set<string>
): React.ReactNode {
  if (
    node === null ||
    node === undefined ||
    typeof node === 'boolean' ||
    typeof node === 'number'
  ) {
    return node;
  }

  if (typeof node === 'string') {
    const trimmed = node.trim();
    if (trimmed && !protectedExactSet.has(trimmed) && needsTranslation(trimmed, activeLang)) {
      bucket.add(trimmed);
    }
    return node;
  }

  if (Array.isArray(node)) {
    return node.map((child) =>
      expandAndCollectPdfStrings(child, activeLang, protectedExactSet, bucket)
    );
  }

  if (React.isValidElement(node)) {
    if (typeof node.type === 'function') {
      const fnComp = node.type as (p: unknown) => React.ReactNode;
      const expanded = fnComp(node.props);
      return expandAndCollectPdfStrings(expanded, activeLang, protectedExactSet, bucket);
    }

    const elProps = node.props as { children?: React.ReactNode };
    if (elProps && elProps.children !== undefined) {
      const nextChildren = expandAndCollectPdfStrings(
        elProps.children,
        activeLang,
        protectedExactSet,
        bucket
      );
      return cloneElementWithChildren(node, undefined, nextChildren);
    }
  }

  return node;
}

function applyTranslationsToPdfTree(
  node: React.ReactNode,
  map: Map<string, string>,
  protectedExactSet: Set<string>,
  state: { hasExtendedUnicode: boolean }
): React.ReactNode {
  if (
    node === null ||
    node === undefined ||
    typeof node === 'boolean' ||
    typeof node === 'number'
  ) {
    return node;
  }

  if (typeof node === 'string') {
    const match = node.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!match) return node;
    const [, leadingWs, core, trailingWs] = match;
    let finalCore = core;
    if (core && !protectedExactSet.has(core) && map.has(core)) {
      finalCore = map.get(core)!;
    }
    if (MULTI_SCRIPT_UNICODE_RE.test(finalCore)) {
      state.hasExtendedUnicode = true;
    }
    return `${leadingWs}${finalCore}${trailingWs}`;
  }

  if (Array.isArray(node)) {
    return node.map((child) =>
      applyTranslationsToPdfTree(child, map, protectedExactSet, state)
    );
  }

  if (React.isValidElement(node)) {
    const elProps = node.props as { children?: React.ReactNode; style?: unknown };
    if (elProps && elProps.children !== undefined) {
      const nextChildren = applyTranslationsToPdfTree(
        elProps.children,
        map,
        protectedExactSet,
        state
      );
      return cloneElementWithChildren(node, undefined, nextChildren);
    }
  }

  return node;
}

function enforceUnicodeFontOnPages(node: React.ReactNode): React.ReactNode {
  if (!React.isValidElement(node)) return node;
  const elProps = node.props as { children?: React.ReactNode; style?: unknown };

  if (node.type === Page) {
    const baseStyle = Array.isArray(elProps.style)
      ? [...elProps.style, { fontFamily: 'ObligeUnicode' }]
      : elProps.style
      ? [elProps.style, { fontFamily: 'ObligeUnicode' }]
      : { fontFamily: 'ObligeUnicode' };
    return cloneElementWithChildren(node, { style: baseStyle }, elProps.children);
  }

  if (elProps && elProps.children !== undefined) {
    const mappedChildren = Array.isArray(elProps.children)
      ? elProps.children.map((c) => enforceUnicodeFontOnPages(c))
      : enforceUnicodeFontOnPages(elProps.children);
    return cloneElementWithChildren(node, undefined, mappedChildren);
  }

  return node;
}

async function buildLocalizedPdfDocumentElement(
  props: ClinicalReportPdfProps,
  customFontsDir?: string
): Promise<React.ReactElement<React.ComponentProps<typeof Document>>> {
  ensurePdfFontsRegistered(customFontsDir);
  const activeLang: Language = props.language || props.demographics.language || 'en';

  if (props.translationDictionary) {
    importRuntimeCacheEntries(activeLang, props.translationDictionary);
  }

  const protectedExact = new Set<string>();
  if (props.demographics.name?.trim()) {
    protectedExact.add(props.demographics.name.trim());
  }
  if (props.demographics.email?.trim()) {
    protectedExact.add(props.demographics.email.trim());
  }

  const rawRoot = ClinicalReportPdfDocument(props) as React.ReactElement;
  const uniqueBucket = new Set<string>();
  const expandedRoot = expandAndCollectPdfStrings(
    rawRoot,
    activeLang,
    protectedExact,
    uniqueBucket
  );

  const uniqueList = Array.from(uniqueBucket);
  const translationLookup = new Map<string, string>();
  if (uniqueList.length > 0) {
    const translatedList = await translateBatch(uniqueList, activeLang);
    uniqueList.forEach((src, idx) => {
      translationLookup.set(src, translatedList[idx] ?? src);
    });
  }

  const unicodeState = {
    hasExtendedUnicode:
      activeLang === 'ja' ||
      activeLang === 'zh' ||
      activeLang === 'th' ||
      activeLang === 'hi',
  };

  let localizedTree = applyTranslationsToPdfTree(
    expandedRoot,
    translationLookup,
    protectedExact,
    unicodeState
  );

  if (unicodeState.hasExtendedUnicode) {
    await Promise.all([
      Font.load({ fontFamily: 'ObligeUnicode', fontWeight: 400 }),
      Font.load({ fontFamily: 'ObligeUnicode', fontWeight: 600 }),
      Font.load({ fontFamily: 'ObligeUnicode', fontWeight: 700 }),
    ]);
    localizedTree = enforceUnicodeFontOnPages(localizedTree);
  }

  return localizedTree as React.ReactElement<React.ComponentProps<typeof Document>>;
}

/**
 * Programmatically renders the Clinical Report React-PDF Document into a downloadable vector PDF Blob.
 */
export async function generateClinicalReportPdfBlob(
  props: ClinicalReportPdfProps,
  customFontsDir?: string
): Promise<Blob> {
  const docElement = await buildLocalizedPdfDocumentElement(props, customFontsDir);
  const instance = pdf(docElement);
  return await instance.toBlob();
}

/**
 * Renders the Clinical Report React-PDF Document into a raw ArrayBuffer for zero-copy Web Worker transfer,
 * along with any newly translated dictionary entries learned during rendering.
 */
export async function generateClinicalReportPdfBuffer(
  props: ClinicalReportPdfProps,
  customFontsDir?: string
): Promise<{ buffer: ArrayBuffer; learnedTranslations: Record<string, string> }> {
  const activeLang: Language = props.language || props.demographics.language || 'en';
  const blob = await generateClinicalReportPdfBlob(props, customFontsDir);
  const buffer = await blob.arrayBuffer();
  return {
    buffer,
    learnedTranslations: exportRuntimeCacheSnapshot(activeLang),
  };
}
