import React, { useEffect, useState } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  Brain, 
  ClipboardList, 
  Download, 
  Headphones, 
  ShieldAlert, 
  Stethoscope, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  Scale, 
  ShieldCheck,
  ChevronDown,
  Info
} from 'lucide-react';
import { UserDemographics, SoundScreeningResult, CognitiveClockResult, CognitiveMemoryResult, CognitivePatternResult, Language } from '../types';
import { AssessmentSummary } from '../utils/scoring';
import { PdfReportModal } from './PdfReportModal';
import { prewarmClinicalPdfWorker } from './pdf/pdfWorkerClient';
import { ExternalAssessmentRecordPanel } from './ExternalAssessmentRecordPanel';
import { getT, tr } from '../utils/localize';
import { formatMemoryWord } from '../utils/localize';

const EMPTY_ANSWERS: Record<number, string> = {};

interface Step5Props {
  demographics: UserDemographics;
  summary: AssessmentSummary;
  soundResults: SoundScreeningResult[];
  clockResult: CognitiveClockResult | null;
  patternResult?: CognitivePatternResult | null;
  memoryResult?: CognitiveMemoryResult | null;
  questionnaireAnswers?: Record<number, string>;
  onNext: () => void;
  onPrev: () => void;
  onGoToInstitutions: () => void;
  onGoToShare: () => void;
  language?: Language;
  participantId?: string;
}

const Status = ({ complete, label }: { complete: boolean; label: string }) => (
  <span className={`inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide leading-none ${complete ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
    {label}
  </span>
);

/** 한국어 및 다국어를 완벽히 지원하는 글로벌 엔터프라이즈 임상 표준 검사 결과 종합 리포트 화면 */
export const Step5IntegratedReport: React.FC<Step5Props> = ({
  demographics, 
  summary, 
  soundResults, 
  clockResult, 
  patternResult, 
  memoryResult, 
  questionnaireAnswers = EMPTY_ANSWERS, 
  onNext, 
  onPrev, 
  onGoToInstitutions, 
  onGoToShare, 
  participantId, 
  language = 'en',
}) => {
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showClinicalDetails, setShowClinicalDetails] = useState(false);

  useEffect(() => {
    prewarmClinicalPdfWorker();
  }, []);
  const questionnaireRecorded = summary.questionnaireTotalAnswered > 0;
  const soundRecorded = soundResults.length > 0;
  const t = getT(language);
  const isKo = language === 'ko';

  const dualRisk = summary.dualRisk;
  const soundMetrics = summary.soundScreening;
  const cogMetrics = summary.cognitive;
  const hearingQ = summary.hearingQuestionnaire;

  // Determine risk style tokens
  const riskBorderColor = 
    dualRisk.riskColor === 'rose' ? 'border-rose-300' :
    dualRisk.riskColor === 'amber' ? 'border-amber-300' :
    dualRisk.riskColor === 'indigo' ? 'border-indigo-300' :
    dualRisk.riskColor === 'slate' ? 'border-slate-300' :
    'border-emerald-300';

  const riskBadgeColor = 
    dualRisk.riskColor === 'rose' ? 'bg-rose-600 text-white' :
    dualRisk.riskColor === 'amber' ? 'bg-amber-600 text-white' :
    dualRisk.riskColor === 'indigo' ? 'bg-indigo-600 text-white' :
    dualRisk.riskColor === 'slate' ? 'bg-slate-600 text-white' :
    'bg-emerald-600 text-white';

  const riskAccentText = 
    dualRisk.riskColor === 'rose' ? 'text-rose-700' :
    dualRisk.riskColor === 'amber' ? 'text-amber-700' :
    dualRisk.riskColor === 'indigo' ? 'text-indigo-700' :
    dualRisk.riskColor === 'slate' ? 'text-slate-600' :
    'text-emerald-700';

  const riskIconColor = 
    dualRisk.riskColor === 'rose' ? 'text-rose-600' :
    dualRisk.riskColor === 'amber' ? 'text-amber-600' :
    dualRisk.riskColor === 'indigo' ? 'text-indigo-600' :
    dualRisk.riskColor === 'slate' ? 'text-slate-500' :
    'text-emerald-600';

  const cognitiveTasksComplete = Boolean(clockResult && patternResult && memoryResult);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 animate-fade-in">
      {/* Header Banner */}
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-black uppercase tracking-widest text-purple-700">
                {t.step5.reportTitle}
              </span>
              <span className="inline-flex items-center justify-center text-[10px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full leading-none">
                {t.step5.whoStandardBadge}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">
              {t.step5.metricsTitle}
            </h1>
            <p className="mt-2 max-w-3xl text-sm font-medium leading-relaxed text-slate-600">
              {isKo 
                ? 'WHO 2021 세계 청각 보고서 기준 4분위 순음평균(PTA-4), K-HHIE 청각장애 설문, Borson Mini-Cog© 표준 인지평가 알고리즘 및 란셋 위원회(The Lancet Commission) 청각-인지 복합 위험도 모델을 적용한 공인 임상 스크리닝 리포트입니다.'
                : tr(summary.disclaimer, language)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPdfModal(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-black text-purple-800 transition hover:bg-purple-100 cursor-pointer shadow-xs"
          >
            <Download className="h-4 w-4 text-purple-700" />
            <span>{t.step5.savePdfBtn}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600">
          <span>
            {t.step5.participant}:{' '}
            <strong
              data-no-translate={demographics.name ? 'true' : undefined}
              className="text-slate-900"
            >
              {demographics.name || t.step5.notProvided}
            </strong>
          </span>
          <span>{t.step5.dob}: <strong className="text-slate-900">{demographics.birthdate ? `${demographics.birthdate.split('-')[0] || '1955'}${isKo ? '년생' : ''}` : '1955'}</strong></span>
          <span>{t.step2.answered}: <strong className="text-purple-700">{summary.questionnaireTotalAnswered}</strong></span>
          <span>{t.banners.step3Title}: <strong className="text-purple-700">{summary.soundResponseCount}</strong></span>
          <span>
            {t.step5.miniCogScore}:{' '}
            <strong className="text-indigo-700">
              {cogMetrics.miniCog.totalScore !== null
                ? `${cogMetrics.miniCog.totalScore} / 5 ${t.step5.pointsSuffix}`
                : t.step5.notTested}
            </strong>
          </span>
        </div>
      </header>

      {/* 1. Lancet Commission Dual Sensory-Cognitive Risk Stratification Banner */}
      <section className={`rounded-3xl border-2 bg-white p-6 sm:p-7 shadow-xs ${riskBorderColor}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Activity className={`h-6 w-6 shrink-0 ${riskIconColor}`} />
            <div>
              <span className={`text-[11px] font-black uppercase tracking-wider ${riskAccentText}`}>
                {t.step5.dualRiskBannerTitle}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">
                {isKo ? dualRisk.riskTierKo : tr(dualRisk.riskTierEn, language)}
              </h2>
            </div>
          </div>
          <span className={`inline-flex items-center justify-center h-6.5 px-3.5 rounded-full text-xs font-black shadow-xs text-center leading-none ${riskBadgeColor}`}>
            {dualRisk.riskTier}
          </span>
        </div>

        <p className="mt-3 text-xs sm:text-sm font-medium leading-relaxed text-slate-700">
          {isKo ? dualRisk.lancetCommissionInsightKo : tr(dualRisk.lancetCommissionInsightEn, language)}
        </p>

        {/* Clinical Action Plan Recommendations */}
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
          <span className="text-xs font-black block text-slate-900">
            {t.step5.actionPlanTitle}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {(isKo ? dualRisk.clinicalActionPlanKo : dualRisk.clinicalActionPlanEn).map((action, idx) => (
              <div key={idx} className="flex items-start gap-2 bg-slate-50 hover:bg-slate-100/70 p-2.5 rounded-xl border border-slate-200/80 transition-colors">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-purple-700" />
                <span className="font-semibold text-slate-800 leading-snug">{isKo ? action : tr(action, language)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Enterprise Clinical Scoring Dashboard: Hearing & Cognitive Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* A. Hearing Health & Pure Tone Metrics */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <Headphones className="h-7 w-7 text-purple-700" />
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-black leading-none ${
                    soundMetrics.ashaScreeningStatus === 'Pass'
                      ? 'bg-emerald-100 text-emerald-800'
                      : soundMetrics.ashaScreeningStatus === 'Refer'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  ASHA {soundMetrics.ashaScreeningStatus}
                </span>
                <Status
                  complete={questionnaireRecorded && soundRecorded}
                  label={
                    questionnaireRecorded && soundRecorded
                      ? isKo
                        ? '기록 완료'
                        : 'Complete'
                      : isKo
                      ? '미완료'
                      : 'Incomplete'
                  }
                />
              </div>
            </div>

            <h2 className="mt-4 text-xl font-black text-slate-950">
              {t.step5.hearingScreeningTitle}
            </h2>

            {/* Metric Highlights */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-purple-50/70 border border-purple-100 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.step5.betterEarPta4}</span>
                <span className="text-xl font-black text-purple-900">
                  {soundMetrics.betterEarPta4 !== null
                    ? `${soundMetrics.betterEarPta4} dB HL`
                    : t.step5.notTested}
                </span>
                <span className="text-[10px] font-bold text-purple-700 block mt-0.5 truncate">
                  {isKo ? soundMetrics.whoClassificationKo : tr(soundMetrics.whoClassificationEn, language)}
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.step5.hhieIndex}</span>
                <span className="text-xl font-black text-slate-900">
                  {hearingQ.hasResponses ? `${hearingQ.percentageScore}%` : t.step5.notTested}
                </span>
                <span className="text-[10px] font-bold text-slate-600 block mt-0.5 truncate">
                  {isKo ? hearingQ.handicapLabelKo : tr(hearingQ.handicapLabelEn, language)}
                </span>
              </div>
            </div>

            {/* Detailed Audiometric Rows */}
            <div className="mt-4 space-y-2 text-xs text-slate-700">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.lrPta4}</span>
                <span className="font-black text-slate-900">
                  {soundMetrics.isTested
                    ? `${isKo ? '좌' : 'L'}: ${soundMetrics.leftPta4 !== null ? `${soundMetrics.leftPta4} dB` : '—'} / ${isKo ? '우' : 'R'}: ${soundMetrics.rightPta4 !== null ? `${soundMetrics.rightPta4} dB` : '—'}`
                    : t.step5.notTested}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.hfPta}</span>
                <span className="font-black text-slate-900">
                  {soundMetrics.leftHfPta !== null || soundMetrics.rightHfPta !== null
                    ? `${isKo ? '좌' : 'L'}: ${soundMetrics.leftHfPta !== null ? `${soundMetrics.leftHfPta} dB` : '—'} / ${isKo ? '우' : 'R'}: ${soundMetrics.rightHfPta !== null ? `${soundMetrics.rightHfPta} dB` : '—'}`
                    : t.step5.notTested}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.interauralAsymmetry}</span>
                <span className={`font-black ${soundMetrics.isAsymmetric ? 'text-rose-600' : 'text-slate-900'}`}>
                  {soundMetrics.asymmetryDb !== null
                    ? `${soundMetrics.asymmetryDb} dB ${soundMetrics.isAsymmetric ? `(${t.step5.asymmetryReferral})` : `(${t.step5.asymmetryNormal})`}`
                    : t.step5.notTested}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.hearingHealthIndex}</span>
                <span className="font-black text-purple-700">
                  {questionnaireRecorded || soundRecorded
                    ? `${summary.hearingCareIndex} / 100`
                    : t.step5.notTested}
                </span>
              </div>
            </div>

            {/* Otologic Red Flags */}
            {hearingQ.hasOtologicRedFlags && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900">
                <div className="flex items-center gap-1 font-black mb-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  <span>{t.step5.fdaRedFlags}</span>
                </div>
                <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                  {hearingQ.otologicRedFlags.map((flag, idx) => (
                    <li key={idx}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            * {t.step5.whoFootnote}
          </div>
        </section>

        {/* B. Cognitive Function & Mini-Cog Metrics */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <Brain className="h-7 w-7 text-indigo-700" />
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-black leading-none ${
                    !cogMetrics.miniCog.isComplete
                      ? 'bg-slate-100 text-slate-600'
                      : cogMetrics.miniCog.isPositiveScreen
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {!cogMetrics.miniCog.isComplete
                    ? isKo
                      ? cogMetrics.miniCog.isTested
                        ? '부분 완료'
                        : '검사 미실시'
                      : cogMetrics.miniCog.isTested
                      ? 'Partial'
                      : 'Not Tested'
                    : isKo
                    ? cogMetrics.miniCog.isPositiveScreen
                      ? '양성 선별'
                      : '음성 선별'
                    : cogMetrics.miniCog.isPositiveScreen
                    ? 'Screen Positive'
                    : 'Screen Negative'}
                </span>
                <Status
                  complete={cognitiveTasksComplete}
                  label={
                    cognitiveTasksComplete
                      ? isKo
                        ? '과제 완료'
                        : 'Complete'
                      : isKo
                      ? '미완료'
                      : 'Incomplete'
                  }
                />
              </div>
            </div>

            <h2 className="mt-4 text-xl font-black text-slate-950">
              {t.step5.neurocognitiveTitle}
            </h2>

            {/* Metric Highlights */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.step5.miniCogScore}</span>
                <span className="text-xl font-black text-indigo-900">
                  {cogMetrics.miniCog.totalScore !== null
                    ? `${cogMetrics.miniCog.totalScore} / 5 ${t.step5.pointsSuffix}`
                    : cogMetrics.miniCog.isTested
                    ? t.step5.incompleteStatus
                    : t.step5.notTested}
                </span>
                <span className="text-[10px] font-bold text-indigo-700 block mt-0.5 truncate">
                  {isKo ? cogMetrics.miniCog.statusKo : tr(cogMetrics.miniCog.statusEn, language)}
                </span>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">{t.step5.gciIndex}</span>
                <span className="text-xl font-black text-slate-900">
                  {cogMetrics.globalCognitiveIndex !== null
                    ? `${cogMetrics.globalCognitiveIndex} / 100`
                    : t.step5.notTested}
                </span>
                <span className="text-[10px] font-bold text-slate-600 block mt-0.5 truncate">
                  {isKo ? cogMetrics.globalCognitiveTierKo : tr(cogMetrics.globalCognitiveTierEn, language)}
                </span>
              </div>
            </div>

            {/* Detailed Subtest Rows */}
            <div className="mt-4 space-y-2 text-xs text-slate-700">
              <div className="py-1.5 border-b border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-500">{t.step5.delayedRecall}</span>
                  <span className="font-black text-slate-900">
                    {cogMetrics.miniCog.wordRecallScore !== null
                      ? `${cogMetrics.miniCog.wordRecallScore} / 3 ${t.step5.pointsSuffix}`
                      : t.step5.notTested}
                  </span>
                </div>
                {memoryResult?.delayedRecalled && (
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {t.step5.recalledWords}
                    <span className="font-semibold text-indigo-700">
                      {memoryResult.delayedRecalled.length > 0
                        ? memoryResult.delayedRecalled.map((w) => formatMemoryWord(w, language)).join(', ')
                        : t.step5.noneWords}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.clockDrawingTask}</span>
                <span className="font-black text-slate-900">
                  {cogMetrics.miniCog.clockScore !== null
                    ? `${cogMetrics.miniCog.clockScore} / 2 ${t.step5.pointsSuffix} (${cogMetrics.miniCog.clockScore === 2 ? t.step5.normalStatus : t.step5.abnormalStatus})`
                    : t.step5.notTested}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.matrixReasoningTask}</span>
                <span className="font-black text-slate-900">
                  {cogMetrics.matrixReasoningScore !== null
                    ? `${cogMetrics.matrixReasoningScore} / 4 ${t.step5.itemsCount} (${cogMetrics.matrixReasoningPercentage}%)`
                    : t.step5.notTested}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium text-slate-500">{t.step5.visualMemoryTask}</span>
                <span className="font-black text-slate-900">
                  {cogMetrics.visualMemoryScore !== null
                    ? `${cogMetrics.visualMemoryScore} / 3 ${t.step5.itemsCount} (${cogMetrics.visualMemoryPercentage}%)`
                    : t.step5.notTested}
                </span>
              </div>
            </div>

            {/* Mini-Cog Clinical Interpretation Note */}
            <div className="mt-3 p-3 bg-indigo-50/80 border border-indigo-200 rounded-xl text-xs text-indigo-950">
              <p className="font-semibold leading-relaxed">
                {isKo ? cogMetrics.miniCog.clinicalInterpretationKo : tr(cogMetrics.miniCog.clinicalInterpretationEn, language)}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            * {t.step5.miniCogCutoffNote}
          </div>
        </section>
      </div>

      {/* 3. Clinician Follow-up Queue & Protocols */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Stethoscope className="h-6 w-6 text-purple-700" />
            <h2 className="text-lg font-black text-slate-950">
              {t.step5.clinicalQueueTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowClinicalDetails(!showClinicalDetails)}
            className="text-xs font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{showClinicalDetails ? t.step5.hideProtocols : t.step5.viewProtocols}</span>
          </button>
        </div>

        {showClinicalDetails && (
          <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2 animate-fade-in">
            <h4 className="font-black text-slate-900">{t.step5.clinicalStandardsHeader}</h4>
            <p><strong>1. WHO (2021) PTA-4:</strong> 500, 1000, 2000, 4000 Hz 4개 주파수 역치 평균. 경도(20~35 dB), 중등도(35~50 dB), 중고도(50~65 dB), 고도(65~80 dB), 심도(80~95 dB), 전농(≥95 dB).</p>
            <p><strong>2. ASHA Pure Tone Protocol:</strong> 1000, 2000, 4000 Hz 주파수에서 25 dB HL 자극에 양측 귀 모두 인지 시 Pass, 1개 이상 미흡 시 Refer.</p>
            <p><strong>3. Borson Mini-Cog© Algorithm:</strong> 3단어 지연 회상(0~3점) + 시계 그리기(CDT, 0 또는 2점) 합산 0~5점. 2점 이하는 민감도 76~99%, 특이도 89~93%로 치매/MCI 정밀평가 의뢰 필요.</p>
            <p><strong>4. The Lancet Commission (2024):</strong> 중년기 및 노년기 난청은 치매 발병 기여 위험도 1위 요인. 청각 저하와 인지 저하가 동반된 경우 복합 고위험군으로 조기 보청기 적합 및 신경과 협진 필수.</p>
          </div>
        )}

        <ol className="mt-5 grid gap-3 text-sm text-slate-700 md:grid-cols-3">
          <li className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <strong className="block text-slate-950">{t.step5.protocolStep1Title}</strong>
            <span className="mt-1 block text-xs leading-relaxed text-slate-600">
              {t.step5.protocolStep1Desc}
            </span>
          </li>
          <li className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <strong className="block text-slate-950">{t.step5.protocolStep2Title}</strong>
            <span className="mt-1 block text-xs leading-relaxed text-slate-600">
              {t.step5.protocolStep2Desc}
            </span>
          </li>
          <li className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <strong className="block text-slate-950">{t.step5.protocolStep3Title}</strong>
            <span className="mt-1 block text-xs leading-relaxed text-slate-600">
              {t.step5.protocolStep3Desc}
            </span>
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onGoToInstitutions}
            className="rounded-xl bg-purple-700 px-4 py-2.5 text-xs font-black text-white transition hover:bg-purple-800 cursor-pointer shadow-md shadow-purple-700/20"
          >
            {t.step5.findCareOptionsBtn}
          </button>
          <button
            type="button"
            onClick={onGoToShare}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-black text-slate-800 transition hover:bg-slate-50 cursor-pointer"
          >
            {t.step5.shareFollowupBtn}
          </button>
        </div>
      </section>

      {/* External Assessment Record Panel (MoCA, Diagnostic Audiometry) */}
      <ExternalAssessmentRecordPanel participantId={participantId} language={language} />

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-xs font-black text-slate-800 transition hover:bg-slate-200 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.buttons.prev}</span>
        </button>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-xs font-black text-white transition hover:bg-purple-800 cursor-pointer shadow-md shadow-purple-700/20"
        >
          <span>{t.buttons.next}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* PDF Export & Print Modal */}
      <PdfReportModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        demographics={demographics}
        summary={summary}
        soundResults={soundResults}
        clockResult={clockResult}
        patternResult={patternResult}
        memoryResult={memoryResult}
        questionnaireAnswers={questionnaireAnswers}
        language={language}
      />
    </div>
  );
};
