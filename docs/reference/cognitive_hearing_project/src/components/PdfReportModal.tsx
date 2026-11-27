import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  X,
  Check,
  Loader2,
  FileText,
  Headphones,
  Brain,
  Clock,
  User,
  ShieldAlert,
  Info,
  Printer,
  LayoutList,
  Eye,
} from 'lucide-react';
import {
  UserDemographics,
  SoundScreeningResult,
  CognitiveClockResult,
  CognitiveMemoryResult,
  CognitivePatternResult,
  Language,
} from '../types';
import { AssessmentSummary } from '../utils/scoring';
import { formatDate, formatMemoryWord } from '../utils/localize';
import {
  INFANT_QUESTIONNAIRE_MAP,
  ADOLESCENT_QUESTIONNAIRE,
  ADULT_QUESTIONNAIRE,
} from '../data/questionnaires';
import { localizeQuestionnaire, getOptionLabel } from '../utils/localize';
import {
  EDUCATION_EN_MAP,
  DEVICE_USAGE_EN_MAP,
  localizeDemographicValue,
  localizeSurveyAnswer,
} from './pdf/reportHelpers';
import { renderClinicalReportPdfInWorker } from './pdf/pdfWorkerClient';

interface PdfReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  demographics: UserDemographics;
  summary: AssessmentSummary;
  soundResults: SoundScreeningResult[];
  clockResult: CognitiveClockResult | null;
  patternResult?: CognitivePatternResult | null;
  memoryResult?: CognitiveMemoryResult | null;
  questionnaireAnswers?: Record<number, string>;
  language?: Language;
}

const EMPTY_ANSWERS: Record<number, string> = {};

export const PdfReportModal: React.FC<PdfReportModalProps> = ({
  isOpen,
  onClose,
  demographics,
  summary,
  soundResults,
  clockResult,
  patternResult,
  memoryResult,
  questionnaireAnswers = EMPTY_ANSWERS,
  language = 'en',
}) => {
  const activeLang: Language = language || demographics.language || 'en';
  const isKo = activeLang === 'ko';
  const reportLang: Language = activeLang;

  const supportsInlinePdf =
    typeof navigator !== 'undefined' &&
    typeof navigator.pdfViewerEnabled === 'boolean'
      ? navigator.pdfViewerEnabled
      : true;

  const [viewMode, setViewMode] = useState<'pdf' | 'summary'>(
    supportsInlinePdf ? 'pdf' : 'summary'
  );
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const pendingRenderRef = useRef<Promise<Blob> | null>(null);

  const reportNo = useMemo(
    () => `OBLIGE-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
    // Regenerate report ID each time the modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isOpen]
  );

  // Render the structured vector PDF off the main UI thread via Web Worker when opened
  useEffect(() => {
    if (!isOpen) {
      pendingRenderRef.current = null;
      setPdfBlob(null);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    setIsGeneratingPreview(true);

    const renderPromise = renderClinicalReportPdfInWorker({
      demographics,
      summary,
      soundResults,
      clockResult,
      patternResult,
      memoryResult,
      questionnaireAnswers,
      language: activeLang,
      reportNo,
    });
    pendingRenderRef.current = renderPromise;

    renderPromise
      .then((blob) => {
        if (cancelled) return;
        const objectUrl = URL.createObjectURL(blob);
        setPdfBlob(blob);
        setPdfUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
      })
      .catch((err) => {
        console.error('Failed to pre-render PDF document:', err);
        if (!cancelled) {
          setViewMode('summary');
        }
      })
      .finally(() => {
        if (pendingRenderRef.current === renderPromise) {
          pendingRenderRef.current = null;
        }
        if (!cancelled) {
          setIsGeneratingPreview(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    demographics,
    summary,
    soundResults,
    clockResult,
    patternResult,
    memoryResult,
    questionnaireAnswers,
    activeLang,
    reportNo,
  ]);

  // Lock body scroll and listen for Escape key while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const todayStr = formatDate(new Date(), reportLang, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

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

  const getPdfFileName = () => {
    const safeName = (demographics.name || (isKo ? '수검자' : 'Participant')).replace(
      /[^a-zA-Z0-9가-힣]/g,
      '_'
    );
    const dateTag = new Date().toISOString().slice(0, 10);
    return isKo
      ? `OBLIGE_AI_청각_인지케어_검사결과리포트_${safeName}_${dateTag}.pdf`
      : `OBLIGE_AI_Screening_Report_${safeName}_${dateTag}.pdf`;
  };

  const getOrRenderPdfBlob = async (): Promise<Blob> => {
    if (pdfBlob) return pdfBlob;
    if (pendingRenderRef.current) return await pendingRenderRef.current;
    const renderPromise = renderClinicalReportPdfInWorker({
      demographics,
      summary,
      soundResults,
      clockResult,
      patternResult,
      memoryResult,
      questionnaireAnswers,
      language: activeLang,
      reportNo,
    });
    pendingRenderRef.current = renderPromise;
    try {
      const blob = await renderPromise;
      setPdfBlob(blob);
      setPdfUrl((prev) => {
        if (prev) return prev;
        return URL.createObjectURL(blob);
      });
      return blob;
    } finally {
      if (pendingRenderRef.current === renderPromise) {
        pendingRenderRef.current = null;
      }
    }
  };

  const handleSavePdf = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveSuccess(false);
    setStatusMessage(
      isKo ? '벡터 PDF 리포트를 생성하고 있습니다...' : 'Generating structured vector PDF...'
    );

    try {
      const blob = await getOrRenderPdfBlob();

      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = getPdfFileName();
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 2000);

      setSaveSuccess(true);
      setStatusMessage(
        isKo
          ? 'PDF 리포트가 성공적으로 다운로드되었습니다!'
          : 'PDF report downloaded successfully!'
      );
      setTimeout(() => {
        setSaveSuccess(false);
        setStatusMessage(null);
      }, 4500);
    } catch (err) {
      console.error('Vector PDF export failed:', err);
      setStatusMessage(
        isKo
          ? 'PDF 생성 중 오류가 발생했습니다. 다시 시도해 주세요.'
          : 'Failed to generate PDF report. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenPdfInTab = async () => {
    try {
      if (pdfUrl) {
        window.open(pdfUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      const blob = await getOrRenderPdfBlob();
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error('Failed to open PDF tab:', err);
    }
  };

  const answeredQuestions = questions.filter((q) => questionnaireAnswers[q.id] !== undefined);

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 md:p-6 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex h-[92vh] max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl animate-scale-up">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-600 text-white font-black shadow-md">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black tracking-wider text-purple-400">OBLIGE AI</span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {isKo ? '공식 선별 검사 결과 리포트' : 'Official Screening Result Report'}
                </span>
              </div>
              <h2 className="text-base font-black text-white sm:text-lg">
                {isKo ? '결과 리포트 미리보기' : 'Report Preview'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* View Mode Switcher */}
            {supportsInlinePdf && (
              <div className="inline-flex rounded-xl bg-slate-900 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewMode('pdf')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    viewMode === 'pdf'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{isKo ? 'PDF 문서 뷰' : 'PDF Document'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('summary')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    viewMode === 'summary'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                  <span>{isKo ? '웹 요약 뷰' : 'Web Summary'}</span>
                </button>
              </div>
            )}

            {/* Save PDF Button */}
            <button
              type="button"
              onClick={handleSavePdf}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-emerald-600/30 transition hover:bg-emerald-700 active:scale-95 disabled:opacity-60 cursor-pointer"
              title={isKo ? 'PDF 파일 다운로드 저장' : 'Download PDF Report'}
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {isSaving
                  ? isKo
                    ? 'PDF 생성 중...'
                    : 'Generating PDF...'
                  : isKo
                  ? 'PDF로 저장'
                  : 'Save PDF'}
              </span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-800 p-2 text-slate-300 transition hover:bg-slate-700 hover:text-white cursor-pointer"
              title={isKo ? '닫기' : 'Close'}
              aria-label={isKo ? '닫기' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Status Banner */}
        {statusMessage && (
          <div
            className={`flex items-center justify-between border-b px-6 py-2 text-xs font-bold animate-fade-in ${
              saveSuccess
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-purple-200 bg-purple-50 text-purple-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {saveSuccess ? (
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Loader2 className="h-4 w-4 text-purple-600 animate-spin shrink-0" />
              )}
              <span>{statusMessage}</span>
            </div>
          </div>
        )}

        {/* Main Viewport: Native Vector PDF Viewer OR Responsive Web Summary */}
        {viewMode === 'pdf' && supportsInlinePdf ? (
          <div className="flex-1 bg-slate-200/80 flex flex-col overflow-hidden">
            {isGeneratingPreview || !pdfUrl ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-600">
                <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
                <p className="text-sm font-bold text-slate-800">
                  {isKo
                    ? '정밀 구조화된 A4 PDF 문서를 렌더링하고 있습니다...'
                    : 'Rendering structured A4 vector PDF document...'}
                </p>
              </div>
            ) : (
              <iframe
                src={`${pdfUrl}#view=FitH`}
                title={isKo ? '공식 PDF 리포트 미리보기' : 'Official PDF Report Preview'}
                className="w-full h-full border-0 bg-slate-300"
              />
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4 sm:p-8 space-y-6">
            {/* ==================== SUMMARY SHEET ==================== */}
            <div
              className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-slate-900 shadow-sm"
            >
              {/* Header */}
              <header className="border-b-2 border-slate-900 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-black tracking-widest text-purple-700">
                      OBLIGE AI HEALTHCARE
                    </p>
                    <h1 className="mt-1 text-xl font-black sm:text-2xl">
                      {isKo
                        ? '종합 청각 & 인지케어 선별검사 결과 리포트'
                        : 'Comprehensive Hearing & Cognitive Screening Report'}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 font-medium">
                      Encounter Screening Assessment Summary · Embargo Media Inc.
                    </p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    <p className="font-bold text-slate-800">
                      {isKo ? '검사 일시:' : 'Date:'} {todayStr}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px]">
                      {isKo ? '문서번호:' : 'Report ID:'} {reportNo}
                    </p>
                  </div>
                </div>
              </header>

              {/* 1. Participant Info */}
              <section className="space-y-2">
                <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
                  <User className="h-4 w-4 text-purple-700" />
                  <span>{isKo ? '수검자 기본 정보' : 'Participant Information'}</span>
                </h2>
                <div className="overflow-hidden rounded-xl border border-slate-200 text-xs sm:text-sm">
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y divide-slate-200">
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '성명' : 'Name'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">
                      {demographics.name || (isKo ? '익명 (미기재)' : 'Anonymous')}
                    </div>
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '성별 / 생년월일' : 'Gender / DOB'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">
                      <span className="font-bold">{genderLabel}</span> / {formattedDob}
                    </div>
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '연령군 분류' : 'Age Group'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">
                      {demographics.ageGroup === 'infant'
                        ? isKo
                          ? `영유아 (${demographics.infantMonthStage}개월)`
                          : `Infant (${demographics.infantMonthStage} mos)`
                        : demographics.ageGroup === 'adolescent'
                        ? isKo
                          ? '청소년 (만 13~18세)'
                          : 'Adolescent (13–18 yrs)'
                        : isKo
                        ? '성인·노인 (만 19세 이상)'
                        : 'Adult (19+ yrs)'}
                    </div>
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '최종 학력' : 'Education'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">{educationLabel}</div>
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '보청기 착용 여부' : 'Hearing Device'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">{hearingDeviceLabel}</div>
                    <div className="bg-slate-50 p-2.5 font-bold text-slate-700">
                      {isKo ? '검사 언어' : 'Language'}
                    </div>
                    <div className="p-2.5 font-semibold text-slate-900">
                      {activeLang.toUpperCase()}
                    </div>
                  </div>
                </div>
              </section>

              {/* Lancet Commission Dual Risk Banner (White Background) */}
              <div
                className={`p-4 rounded-xl border-2 bg-white ${
                  summary.dualRisk?.riskColor === 'rose'
                    ? 'border-rose-300'
                    : summary.dualRisk?.riskColor === 'amber'
                    ? 'border-amber-300'
                    : summary.dualRisk?.riskColor === 'indigo'
                    ? 'border-indigo-300'
                    : summary.dualRisk?.riskColor === 'slate'
                    ? 'border-slate-300'
                    : 'border-emerald-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider ${
                      summary.dualRisk?.riskColor === 'rose'
                        ? 'text-rose-700'
                        : summary.dualRisk?.riskColor === 'amber'
                        ? 'text-amber-700'
                        : summary.dualRisk?.riskColor === 'indigo'
                        ? 'text-indigo-700'
                        : summary.dualRisk?.riskColor === 'slate'
                        ? 'text-slate-600'
                        : 'text-emerald-700'
                    }`}
                  >
                    {isKo
                      ? '란셋 위원회 (The Lancet Commission 2024) 청각-인지 복합 위험 계층화'
                      : 'The Lancet Commission 2024 Dual Sensory-Cognitive Stratification'}
                  </span>
                  <span
                    className={`inline-flex items-center justify-center text-[10px] font-black h-5.5 px-3 rounded-full text-white whitespace-nowrap shrink-0 text-center leading-none ${
                      summary.dualRisk?.riskColor === 'rose'
                        ? 'bg-rose-600'
                        : summary.dualRisk?.riskColor === 'amber'
                        ? 'bg-amber-600'
                        : summary.dualRisk?.riskColor === 'indigo'
                        ? 'bg-indigo-600'
                        : summary.dualRisk?.riskColor === 'slate'
                        ? 'bg-slate-600'
                        : 'bg-emerald-600'
                    }`}
                  >
                    {summary.dualRisk?.riskTier}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-900">
                  {isKo ? summary.dualRisk?.riskTierKo : summary.dualRisk?.riskTierEn}
                </h4>
                <p className="text-xs mt-1 text-slate-700 leading-relaxed font-medium">
                  {isKo
                    ? summary.dualRisk?.lancetCommissionInsightKo
                    : summary.dualRisk?.lancetCommissionInsightEn}
                </p>
              </div>

              {/* 2. Hearing Health Records */}
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
                  <Headphones className="h-4 w-4 text-purple-700" />
                  <span>
                    1.{' '}
                    {isKo
                      ? '청각 건강 선별 검사 기록'
                      : 'Hearing Health Screening Records'}
                  </span>
                </h2>

                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <span className="text-xs font-black text-slate-900">
                      {isKo ? '표준 문진:' : 'Survey:'} {localizedStage.title}
                    </span>
                    <span className="inline-flex items-center justify-center rounded-md bg-purple-100 h-5.5 px-2.5 text-[11px] font-bold text-purple-900 whitespace-nowrap shrink-0 text-center leading-none">
                      {isKo
                        ? `응답 완료: ${summary.questionnaireTotalAnswered} / ${questions.length} 문항`
                        : `Completed: ${summary.questionnaireTotalAnswered} / ${questions.length} Items`}
                    </span>
                  </div>

                  {answeredQuestions.length > 0 ? (
                    <div className="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-1 text-xs">
                      {answeredQuestions.map((q) => (
                        <div
                          key={q.id}
                          className="flex items-start justify-between gap-2 py-1 border-b border-slate-100 last:border-0"
                        >
                          <span className="text-slate-700 flex-1 leading-snug">
                            {q.id}. {q.text}
                          </span>
                          <span className="inline-flex items-center justify-center font-bold text-purple-800 shrink-0 bg-white h-5.5 px-2.5 rounded border border-slate-200 whitespace-nowrap leading-none">
                            {localizeSurveyAnswer(questionnaireAnswers[q.id], activeLang)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">
                      {isKo
                        ? `기록된 설문 응답: ${summary.questionnaireTotalAnswered}건 완료`
                        : `Questionnaire responses captured: ${summary.questionnaireTotalAnswered}`}
                    </p>
                  )}
                </div>

                {/* Pure Tone Table */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">
                      {isKo
                        ? '소리 인지 선별 반응 테스트 (퓨어톤 500Hz ~ 5,000Hz)'
                        : 'Sound Perception Reference Test (Pure tone 500Hz ~ 5,000Hz)'}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border border-slate-200">
                      <thead className="bg-slate-100 text-slate-700">
                        <tr>
                          <th className="p-2 border-b border-slate-200 font-bold">
                            {isKo ? '귀 구분' : 'Ear'}
                          </th>
                          {targetFrequencies.map((freq) => (
                            <th key={freq} className="p-2 border-b border-slate-200 font-bold text-center">
                              {freq >= 1000 ? `${freq / 1000}kHz` : `${freq}Hz`}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="p-2 font-bold text-slate-800 bg-slate-50">
                            {isKo ? '우측 귀' : 'Right Ear'}
                          </td>
                          {targetFrequencies.map((freq) => {
                            const res = rightEarResults.find((r) => r.frequency === freq);
                            const heard = res ? res.heard : soundResults.length > 0;
                            return (
                              <td key={freq} className="p-2 text-center">
                                {res ? (
                                  <span
                                    className={`inline-flex items-center justify-center h-5 px-2 rounded text-[11px] font-bold whitespace-nowrap leading-none ${
                                      heard
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {heard
                                      ? isKo
                                        ? '인지(O)'
                                        : 'Heard (O)'
                                      : isKo
                                      ? '미흡(X)'
                                      : 'Missed (X)'}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                        <tr>
                          <td className="p-2 font-bold text-slate-800 bg-slate-50">
                            {isKo ? '좌측 귀' : 'Left Ear'}
                          </td>
                          {targetFrequencies.map((freq) => {
                            const res = leftEarResults.find((r) => r.frequency === freq);
                            const heard = res ? res.heard : soundResults.length > 0;
                            return (
                              <td key={freq} className="p-2 text-center">
                                {res ? (
                                  <span
                                    className={`inline-flex items-center justify-center h-5 px-2 rounded text-[11px] font-bold whitespace-nowrap leading-none ${
                                      heard
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {heard
                                      ? isKo
                                        ? '인지(O)'
                                        : 'Heard (O)'
                                      : isKo
                                      ? '미흡(X)'
                                      : 'Missed (X)'}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 text-[11px]">-</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              {/* 3. Neurocognitive Screening Records */}
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
                  <Brain className="h-4 w-4 text-indigo-700" />
                  <span>
                    2.{' '}
                    {isKo
                      ? '신경인지기능 선별 과제 기록'
                      : 'Neurocognitive Screening Records'}
                  </span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Clock Drawing Task */}
                  <div className="rounded-xl border border-slate-200 p-4 space-y-3 bg-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-indigo-600" />{' '}
                        {isKo ? '시계 그리기 과제 (Mini-Cog)' : 'Clock Drawing Task (Mini-Cog)'}
                      </span>
                      <span
                        className={`inline-flex items-center justify-center text-[10px] font-bold h-5 px-2.5 rounded-full whitespace-nowrap shrink-0 text-center leading-none ${
                          clockResult
                            ? 'bg-indigo-100 text-indigo-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {clockResult
                          ? isKo
                            ? '수검 기록 완료'
                            : 'Recorded'
                          : isKo
                          ? '미실시'
                          : 'Not captured'}
                      </span>
                    </div>

                    {clockResult?.canvasDataUrl ? (
                      <div className="flex flex-col items-center gap-2 py-1">
                        <img
                          src={clockResult.canvasDataUrl}
                          alt="Clock drawing result"
                          className="h-36 w-36 object-contain rounded-xl border border-slate-200 bg-white shadow-xs"
                        />
                        <span className="text-[11px] text-slate-500 font-medium">
                          {isKo ? '수검자 직접 드로잉 캡처본' : 'Captured Drawing'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex h-28 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400 font-medium">
                        {isKo
                          ? '시계 그리기 캔버스 이미지 미기록'
                          : 'Clock canvas not recorded'}
                      </div>
                    )}

                    <ul className="space-y-1.5 text-xs text-slate-600 pt-1 border-t border-slate-100">
                      <li className="flex items-center justify-between">
                        <span>• {isKo ? '숫자 1~12 완전성' : 'Numbers 1–12 complete'}</span>
                        <span className="font-bold text-slate-800">
                          {clockResult
                            ? clockResult.hasAllNumbers
                              ? isKo
                                ? '✓ 충족'
                                : '✓ Met'
                              : isKo
                              ? '미흡'
                              : 'Not Met'
                            : isKo
                            ? '미실시'
                            : 'Not tested'}
                        </span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>• {isKo ? '숫자 시계방향 순서' : 'Clockwise sequence'}</span>
                        <span className="font-bold text-slate-800">
                          {clockResult
                            ? clockResult.isClockwise
                              ? isKo
                                ? '✓ 충족'
                                : '✓ Met'
                              : isKo
                              ? '미흡'
                              : 'Not Met'
                            : isKo
                            ? '미실시'
                            : 'Not tested'}
                        </span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>• {isKo ? '12·3·6·9 위치 정확도' : 'Positions 12, 3, 6, 9 accurate'}</span>
                        <span className="font-bold text-slate-800">
                          {clockResult
                            ? clockResult.isPositionsAccurate
                              ? isKo
                                ? '✓ 충족'
                                : '✓ Met'
                              : isKo
                              ? '미흡'
                              : 'Not Met'
                            : isKo
                            ? '미실시'
                            : 'Not tested'}
                        </span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>• {isKo ? '11시 10분 바늘 표현' : 'Hands showing 11:10'}</span>
                        <span className="font-bold text-slate-800">
                          {clockResult
                            ? clockResult.isHandsCorrect
                              ? isKo
                                ? '✓ 충족'
                                : '✓ Met'
                              : isKo
                              ? '미흡'
                              : 'Not Met'
                            : isKo
                            ? '미실시'
                            : 'Not tested'}
                        </span>
                      </li>
                      <li className="flex items-center justify-between pt-1.5 border-t border-dashed border-slate-200">
                        <span className="font-bold text-slate-800">
                          {isKo ? 'dCDT 채점 결과' : 'Mini-Cog CDT Result'}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center font-black h-5 px-2 rounded text-[11px] whitespace-nowrap shrink-0 text-center leading-none ${
                            !clockResult
                              ? 'bg-slate-100 text-slate-600'
                              : clockResult.score === 2
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {clockResult
                            ? clockResult.score === 2
                              ? isKo
                                ? '2점 만점 (정상)'
                                : '2/2 (Normal Clock)'
                              : isKo
                              ? '0점 (선별 양성)'
                              : '0/2 (Abnormal Clock)'
                            : isKo
                            ? '미실시'
                            : 'Not completed'}
                        </span>
                      </li>
                    </ul>
                  </div>

                  {/* Pattern & Delayed Word Recall */}
                  <div className="rounded-xl border border-slate-200 p-4 space-y-4 bg-white flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-slate-900">
                          {isKo ? '시각 패턴 매트릭스 과제' : 'Visual Pattern Matrix'}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center text-[10px] font-bold h-5 px-2.5 rounded-full whitespace-nowrap shrink-0 text-center leading-none ${
                            patternScore !== null
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {patternScore !== null
                            ? `${patternScore} / 4 (${patternPercentage}%)`
                            : isKo
                            ? '미실시'
                            : 'Not captured'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {patternScore !== null
                          ? isKo
                            ? `도형 매트릭스 4문항 추론: ${patternScore} / 4문항 정답 (${patternPercentage}%) • ${
                                summary.cognitive?.matrixReasoningLabelKo || '추상 규칙 추론'
                              }`
                            : `Matrix reasoning task: ${patternScore} / 4 correct (${patternPercentage}%) • ${
                                summary.cognitive?.matrixReasoningLabelEn || 'Abstract Reasoning'
                              }`
                          : isKo
                          ? '도형 매트릭스 4문항 추론: 미실시'
                          : 'Matrix reasoning task: Not completed'}
                      </p>

                      <div className="border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900">
                            {isKo ? '단어 지연 회상' : 'Delayed Word Recall'}
                          </span>
                          <span
                            className={`inline-flex items-center justify-center text-[10px] font-bold h-5 px-2.5 rounded-full whitespace-nowrap shrink-0 text-center leading-none ${
                              memoryResult
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {memoryResult
                              ? isKo
                                ? `${memoryResult.score} / 3 회상`
                                : `${memoryResult.score} / 3 Recalled`
                              : isKo
                              ? '미실시'
                              : 'Not captured'}
                          </span>
                        </div>
                        <div className="mt-2 space-y-1.5 text-xs text-slate-600 leading-relaxed">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-slate-700">
                              {isKo ? '실제 회상 단어:' : 'User Recalled Words:'}
                            </span>
                            {formattedRecalledWords.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {formattedRecalledWords.map((w, idx) => (
                                  <span
                                    key={idx}
                                    className="inline-flex items-center justify-center h-5 px-2 rounded-md bg-purple-50 text-purple-900 text-[11px] font-bold border border-purple-200 whitespace-nowrap leading-none"
                                  >
                                    {w}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-indigo-700 font-bold">
                                {memoryResult
                                  ? isKo
                                    ? '회상 단어 없음 (0개)'
                                    : 'None (0 words)'
                                  : isKo
                                  ? '미실시'
                                  : 'Not completed'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            {isKo ? '초기 제시 단어:' : 'Target stimulus words:'}{' '}
                            {formattedTargetWords.join(', ')} (
                            {isKo ? '간섭 과제 후 지연 회상' : 'Delayed recall after interference'})
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg bg-indigo-50/70 p-2.5 text-[11px] text-indigo-900 leading-relaxed">
                      {isKo
                        ? '* 인지 스크리닝은 청각 평가와 독립된 신경인지 참고 지표입니다.'
                        : '* Cognitive task indicators remain separate neurocognitive reference metrics.'}
                    </div>
                  </div>
                </div>
              </section>

              {/* 4. Clinical Guidance */}
              <section className="space-y-2">
                <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
                  <Info className="h-4 w-4 text-purple-700" />
                  <span>
                    3.{' '}
                    {isKo
                      ? '전문의 권고 및 사후관리 가이드'
                      : 'Clinical Guidance & Recommendations'}
                  </span>
                </h2>
                <ol className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-700">
                  <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                    <strong className="block font-black text-slate-900">
                      {isKo ? '1. 기본 조건 확인' : '1. Validate Conditions'}
                    </strong>
                    <span className="block leading-relaxed text-slate-600">
                      {isKo
                        ? '수검자 본인 확인, 검사 환경(소음 배제), 보조기구 착용 여부를 확인합니다.'
                        : 'Confirm identity, testing environment (noise minimization), and device accommodations.'}
                    </span>
                  </li>
                  <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                    <strong className="block font-black text-slate-900">
                      {isKo ? '2. 공인 도구 정밀 평가' : '2. In-Depth Evaluation'}
                    </strong>
                    <span className="block leading-relaxed text-slate-600">
                      {isKo
                        ? 'SSQ-12, 시계 그리기 표준 채점, 공인 MoCA 등 독립적 임상 평가 체계를 적용합니다.'
                        : 'Apply approved clinical instruments (SSQ-12, clock scoring, MoCA) when indicated.'}
                    </span>
                  </li>
                  <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
                    <strong className="block font-black text-slate-900">
                      {isKo ? '3. 이비인후과 전문의 상담' : '3. Specialist Consultation'}
                    </strong>
                    <span className="block leading-relaxed text-slate-600">
                      {isKo
                        ? '특정 주파수 청취 저하나 대화 피로감 지속 시 이비인후과 정밀 청력검사를 권장합니다.'
                        : 'If persistent listening fatigue or frequency-specific deficits occur, consult an ENT or audiologist.'}
                    </span>
                  </li>
                </ol>
              </section>

              {/* Disclaimer */}
              <section className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950 leading-relaxed space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>
                    {isKo
                      ? '선별 검사의 법적 및 임상적 한계 안내 (필독)'
                      : 'Legal & Clinical Screening Disclaimer'}
                  </span>
                </div>
                <p className="text-[11px] text-amber-900">
                  {isKo
                    ? '본 서비스는 질병의 진단, 치료, 처방을 목적으로 하는 의료기기가 아니며, 일상적 웰니스 자가점검 및 선별을 위한 보조 참고 도구입니다. 정확한 청력 및 인지 상태 진단은 반드시 전문 의료기관(이비인후과 및 신경과 등)의 진료를 받으시기 바랍니다.'
                    : 'This digital screening assessment is an informational self-check tool and does not constitute medical diagnosis, treatment, or prescription. Please consult qualified healthcare providers (ENT specialists, audiologists, or neurologists) for clinical evaluations.'}
                </p>
              </section>
            </div>
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-200 px-5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-300 cursor-pointer"
          >
            {isKo ? '닫기' : 'Close'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPdfInTab}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 cursor-pointer"
              title={isKo ? '새 탭에서 PDF 열기 및 인쇄' : 'Open PDF in new tab / Print'}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isKo ? '인쇄 / 새 창 열기' : 'Open / Print PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handleSavePdf}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-sm transition hover:bg-emerald-700 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {isSaving
                  ? isKo
                    ? 'PDF 저장 중...'
                    : 'Saving PDF...'
                  : isKo
                  ? 'PDF로 저장'
                  : 'Save as PDF'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : modalContent;
};
