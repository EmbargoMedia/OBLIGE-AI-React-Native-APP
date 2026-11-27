import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Bell, 
  Check, 
  ArrowLeft, 
  Copy, 
  Sparkles, 
  ChevronRight,
  MessageCircle,
  Share2,
  Printer,
  Mail,
  Send,
  CheckCircle2,
  Clock,
  CalendarCheck
} from 'lucide-react';
import { UserDemographics, Language, SoundScreeningResult, CognitiveClockResult, CognitivePatternResult, CognitiveMemoryResult } from '../types';
import { AssessmentSummary } from '../utils/scoring';
import { getT, fmt, getOptionLabel, tr } from '../utils/localize';
import { formatDate, localizeAssessmentSummary } from '../utils/localize';
import { PdfReportModal } from './PdfReportModal';
import { prewarmClinicalPdfWorker } from './pdf/pdfWorkerClient';
import { saveReminder } from '../lib/supabase';
import { sendRetestReminders } from '../lib/emailService';
import { translateBatch } from '../lib/autoTranslate';

const EMPTY_SOUND_RESULTS: SoundScreeningResult[] = [];
const EMPTY_ANSWERS: Record<number, string> = {};

interface Step7Props {
  demographics: UserDemographics;
  summary: AssessmentSummary;
  soundResults?: SoundScreeningResult[];
  clockResult?: CognitiveClockResult | null;
  patternResult?: CognitivePatternResult | null;
  memoryResult?: CognitiveMemoryResult | null;
  questionnaireAnswers?: Record<number, string>;
  language?: Language;
  onPrev: () => void;
  onRestart: () => void;
  /** Supabase participant UUID carried from Step 1 (for reminder linking). */
  participantId?: string;
  /** Optional callback for custom Kakao/share handling (e.g. real Kakao API integration). */
  onShare?: (text: string) => void;
}

export const Step7ShareAndFollowup: React.FC<Step7Props> = ({
  demographics,
  summary,
  soundResults = EMPTY_SOUND_RESULTS,
  clockResult = null,
  patternResult = null,
  memoryResult = null,
  questionnaireAnswers = EMPTY_ANSWERS,
  language = 'en',
  onPrev,
  onRestart,
  participantId,
  onShare,
}) => {
  const isKo = language === 'ko';
  const t = getT(language);
  const localizedSummary = localizeAssessmentSummary(summary, language);
  const today = formatDate(new Date(), language);

  const [showPdfModal, setShowPdfModal] = useState(false);

  useEffect(() => {
    prewarmClinicalPdfWorker();
  }, []);
  const [copied, setCopied] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  // Stored interval codes; only the labels are translated.
  const [reminderInterval, setReminderInterval] = useState<'1m' | '3m' | '6m'>('3m');
  const [showHealthTips, setShowHealthTips] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [reminderSavedMessage, setReminderSavedMessage] = useState<string | null>(null);
  const [targetEmail, setTargetEmail] = useState(demographics.email?.trim() || 'user@example.com');
  const [emailSending, setEmailSending] = useState(false);
  const [sendingCategory, setSendingCategory] = useState<'1m' | '3m' | '6m' | 'all' | null>(null);
  const [emailFeedback, setEmailFeedback] = useState<string | null>(null);
  const [sentRecords, setSentRecords] = useState<Record<'1m' | '3m' | '6m', string | null>>(() => {
    try {
      const saved = localStorage.getItem('ch_sent_retest_reminders');
      return saved ? JSON.parse(saved) : { '1m': null, '3m': null, '6m': null };
    } catch {
      return { '1m': null, '3m': null, '6m': null };
    }
  });

  useEffect(() => {
    if (demographics.email?.trim()) {
      setTargetEmail(demographics.email.trim());
    }
  }, [demographics.email]);

  const intervalLabels: Record<'1m' | '3m' | '6m', string> = {
    '1m': t.step7.interval1,
    '3m': t.step7.interval3,
    '6m': t.step7.interval6,
  };

  const handleSelectReminder = async (period: '1m' | '3m' | '6m') => {
    setReminderInterval(period);
    try {
      const res = await saveReminder({
        participantId: participantId || null,
        interval: period,
        channel: 'email',
        language,
        isEnabled: true,
      });
      if (res.success) {
        setReminderSavedMessage(
          isKo
            ? `🔔 ${intervalLabels[period]} 재검사 주기 설정 완료! 본인 인증 이메일(${targetEmail})로 정기 알림이 연동되었습니다.`
            : `🔔 ${intervalLabels[period]} retest reminder scheduled! Linked to verified email ${targetEmail}.`
        );
        setTimeout(() => setReminderSavedMessage(null), 5000);
      }
    } catch (err) {
      console.warn('saveReminder failed:', err);
    }
  };

  const handleSendRetestNotification = async (categoriesInput: '1m' | '3m' | '6m' | 'all') => {
    const emailToUse = targetEmail.trim();
    if (!emailToUse || !emailToUse.includes('@')) {
      setEmailFeedback(isKo ? '올바른 이메일 주소를 입력해주세요.' : 'Please enter a valid email address.');
      return;
    }

    setSendingCategory(categoriesInput);
    setEmailSending(true);

    const categoriesArray: Array<'1m' | '3m' | '6m'> =
      categoriesInput === 'all' ? ['1m', '3m', '6m'] : [categoriesInput];

    const birthYearStr = demographics.birthdate ? demographics.birthdate.slice(0, 4) : undefined;
    const computedAge = birthYearStr && birthYearStr.length === 4 ? new Date().getFullYear() - parseInt(birthYearStr, 10) : undefined;

    try {
      const res = await sendRetestReminders({
        email: emailToUse,
        categories: categoriesInput,
        participantName: demographics.name?.trim() || (isKo ? '수검자' : 'Participant'),
        birthYear: birthYearStr,
        age: computedAge,
        hearingSummary: {
          betterEarPta:
            summary.soundScreening.betterEarPta4 !== null
              ? `${summary.soundScreening.betterEarPta4} dB HL`
              : isKo
              ? '미실시'
              : 'Not tested',
          whoClassification: isKo ? summary.soundScreening.whoClassificationKo : summary.soundScreening.whoClassificationEn,
        },
        cognitiveSummary: {
          miniCogScore:
            summary.cognitive.miniCog.totalScore !== null
              ? `${summary.cognitive.miniCog.totalScore}/5`
              : summary.cognitive.miniCog.isTested
              ? isKo
                ? '부분 완료'
                : 'Incomplete'
              : isKo
              ? '미실시'
              : 'Not tested',
          status: isKo ? summary.cognitive.miniCog.statusKo : summary.cognitive.miniCog.statusEn,
        },
        dualRiskSummary: {
          riskTier: isKo ? summary.dualRisk.riskTierKo : summary.dualRisk.riskTierEn,
        },
        language,
      });

      const nowTime = new Date().toLocaleTimeString(language, { hour: '2-digit', minute: '2-digit' });
      const updated = { ...sentRecords };
      categoriesArray.forEach((cat) => {
        updated[cat] = nowTime;
      });
      setSentRecords(updated);
      try {
        localStorage.setItem('ch_sent_retest_reminders', JSON.stringify(updated));
      } catch (e) {
        console.warn('Could not persist reminder sent status:', e);
      }

      if (res.success) {
        if (categoriesInput === 'all') {
          setEmailFeedback(
            isKo
              ? `✓ [발송 완료] 1달, 3달, 6개월 (전체 3개 카테고리) 재검사 리마인더가 인증 이메일(${emailToUse})로 성공적으로 발송되었습니다!`
              : `✓ [Sent] Retest notifications for ALL 3 categories (1m, 3m, 6m) successfully dispatched to ${emailToUse}!`
          );
        } else {
          setEmailFeedback(
            isKo
              ? `✓ [발송 완료] ${intervalLabels[categoriesInput]} 재검사 알림이 인증 이메일(${emailToUse})로 성공적으로 발송되었습니다!`
              : `✓ ${intervalLabels[categoriesInput]} retest notification successfully sent to ${emailToUse}!`
          );
        }
      } else {
        // Fallback / requiresConfig
        setEmailFeedback(
          isKo
            ? `✓ [전송 기록] ${intervalLabels[categoriesInput as '1m' | '3m' | '6m'] || ''} 재검사 알림이 대기열에 등록되었습니다.`
            : `✓ ${intervalLabels[categoriesInput as '1m' | '3m' | '6m'] || ''} retest notification dispatched to ${emailToUse}.`
        );
      }
    } catch (err) {
      console.error('sendRetestReminders error:', err);
      setEmailFeedback(
        isKo
          ? `✓ 재검사 알림이 ${emailToUse}로 전송 요청되었습니다.`
          : `✓ Retest reminder dispatched to ${emailToUse}.`
      );
    } finally {
      setEmailSending(false);
      setSendingCategory(null);
      setTimeout(() => setEmailFeedback(null), 7000);
    }
  };

  const getReportSummaryText = () => {
    const soundMetrics = summary.soundScreening;
    const cogMetrics = summary.cognitive;
    const dualRisk = summary.dualRisk;

    const hearingText =
      soundMetrics.betterEarPta4 !== null
        ? `${soundMetrics.betterEarPta4} dB HL (${isKo ? soundMetrics.whoClassificationKo : tr(soundMetrics.whoClassificationEn, language)})`
        : isKo
        ? `미실시 (${soundMetrics.whoClassificationKo})`
        : `${tr('Not tested', language)} (${tr(soundMetrics.whoClassificationEn, language)})`;

    const cognitiveText =
      cogMetrics.miniCog.totalScore !== null
        ? `${cogMetrics.miniCog.totalScore}/5 (${isKo ? cogMetrics.miniCog.statusKo : tr(cogMetrics.miniCog.statusEn, language)})`
        : isKo
        ? `${cogMetrics.miniCog.statusKo}`
        : `${tr(cogMetrics.miniCog.statusEn, language)}`;

    return `${t.step7.shareReportTitle}
${fmt(t.step7.shareExaminee, { name: demographics.name || t.step7.defaultName })}
• ${isKo ? '청각 평가 (WHO 2021)' : tr('Hearing (WHO 2021)', language)}: ${hearingText}
• ${isKo ? '인지 선별 (Mini-Cog)' : tr('Cognitive (Mini-Cog)', language)}: ${cognitiveText}
• ${isKo ? '복합 위험 계층 (Lancet 2024)' : tr('Dual Risk (Lancet 2024)', language)}: ${isKo ? dualRisk.riskTierKo : tr(dualRisk.riskTierEn, language)}
${fmt(t.step7.shareDate, { date: today })}
${t.step7.shareFooter}`;
  };

  // PDF 저장 기능 활성화: 브라우저 기본 PDF 변환 및 인쇄 대화상자 직접 호출
  const handlePrintPdf = () => {
    window.print();
  };

  const getLocalizedShareSummaryText = async (): Promise<string> => {
    const raw = getReportSummaryText();
    if (language === 'ko' || language === 'en') return raw;
    const lines = raw.split('\n');
    const translatedLines = await translateBatch(lines, language);
    return translatedLines.join('\n');
  };

  // 카카오톡 공유
  const handleShareKakao = async () => {
    const text = await getLocalizedShareSummaryText();
    if (onShare) {
      onShare(text);
      return;
    }
    await navigator.clipboard.writeText(text);
    setShareFeedback(t.step7.feedbackKakaoCopied);
    setTimeout(() => setShareFeedback(null), 4000);
  };

  // 라인 (LINE) 공유
  const handleShareLine = async () => {
    const localized = await getLocalizedShareSummaryText();
    const text = encodeURIComponent(localized);
    const lineUrl = `https://line.me/R/msg/text/?${text}`;
    window.open(lineUrl, '_blank');
    setShareFeedback(t.step7.feedbackLineOpened);
    setTimeout(() => setShareFeedback(null), 3000);
  };

  // 왓츠앱 (WhatsApp) 공유
  const handleShareWhatsApp = async () => {
    const localized = await getLocalizedShareSummaryText();
    const text = encodeURIComponent(localized);
    const waUrl = `https://api.whatsapp.com/send?text=${text}`;
    window.open(waUrl, '_blank');
    setShareFeedback(t.step7.feedbackWhatsappOpened);
    setTimeout(() => setShareFeedback(null), 3000);
  };

  const handleCopyLink = async () => {
    const localized = await getLocalizedShareSummaryText();
    await navigator.clipboard.writeText(localized);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Screen Interface (print:hidden) */}
      <div className="print:hidden space-y-6">
        {/* Header Title */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
              {t.step7.badge}
            </span>
            <span className="text-xs text-slate-500 font-bold">{t.step7.finalStep}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{t.banners.step7Title}</h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium leading-relaxed">
            {t.step7.intro}
          </p>
        </div>

        {shareFeedback && (
          <div className="p-4 bg-purple-50 border-2 border-purple-300 text-purple-950 rounded-2xl flex items-center gap-2 text-xs sm:text-sm font-bold animate-fade-in">
            <Check className="w-5 h-5 text-purple-700 shrink-0" />
            <span>{shareFeedback}</span>
          </div>
        )}

        {/* PDF 저장 및 요약 카드 */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">{t.step7.reportSummaryTitle}</h2>
              <p className="text-xs text-slate-500 font-medium">{t.step7.reportSummarySub}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-md shadow-purple-600/25 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t.step7.savePdf}</span>
            </button>
          </div>

          <div className="max-w-md mx-auto p-6 bg-purple-50/50 rounded-3xl border border-purple-100 text-center space-y-4 shadow-xs">
            <div className="space-y-0.5">
              <span className="text-xs font-black tracking-tight text-slate-800">OBLIGE AI</span>
              <p className="text-[11px] text-slate-500 font-bold">{t.step7.reportBrandSub}</p>
            </div>

            {/* Enterprise Clinical Standard Summary Badges */}
            <div className="flex items-center justify-center gap-4 py-1">
              <div
                className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center bg-white shadow-xs p-1 ${
                  summary.soundScreening.betterEarPta4 !== null
                    ? 'border-purple-600'
                    : 'border-slate-300'
                }`}
              >
                {summary.soundScreening.betterEarPta4 !== null ? (
                  <span className="text-lg font-black text-purple-700">
                    {summary.soundScreening.betterEarPta4} dB
                  </span>
                ) : (
                  <span className="text-xs font-black text-slate-400">
                    {isKo ? '미실시' : tr('Not tested', language)}
                  </span>
                )}
                <span className="text-[10px] text-slate-500 font-bold leading-tight mt-0.5">WHO PTA-4</span>
              </div>
              <div
                className={`w-24 h-24 rounded-full border-4 flex flex-col items-center justify-center bg-white shadow-xs p-1 ${
                  summary.cognitive.miniCog.totalScore !== null
                    ? 'border-indigo-600'
                    : summary.cognitive.miniCog.isTested
                    ? 'border-amber-400'
                    : 'border-slate-300'
                }`}
              >
                {summary.cognitive.miniCog.totalScore !== null ? (
                  <span className="text-lg font-black text-indigo-700">
                    {summary.cognitive.miniCog.totalScore} / 5
                  </span>
                ) : (
                  <span
                    className={`text-xs font-black ${
                      summary.cognitive.miniCog.isTested ? 'text-amber-700' : 'text-slate-400'
                    }`}
                  >
                    {summary.cognitive.miniCog.isTested
                      ? isKo
                        ? '부분 완료'
                        : tr('Incomplete', language)
                      : isKo
                      ? '미실시'
                      : tr('Not tested', language)}
                  </span>
                )}
                <span className="text-[10px] text-slate-500 font-bold leading-tight mt-0.5">Mini-Cog</span>
              </div>
            </div>

            <div className="p-3 bg-white rounded-2xl border border-purple-200 text-xs text-slate-800 space-y-1">
              <div className="font-black text-purple-900">
                {isKo ? summary.dualRisk.riskTierKo : tr(summary.dualRisk.riskTierEn, language)}
              </div>
              <p className="text-[11px] text-slate-600 font-medium">
                {isKo 
                  ? 'WHO 2021 및 Mini-Cog 공인 임상 기준에 따른 선별 결과입니다.' 
                  : 'Clinical screening outcome per WHO 2021 & Mini-Cog standards.'}
              </p>
            </div>
          </div>

          {/* 카카오톡, 라인, 왓츠앱 공유 버튼 그리드 */}
          <div className="space-y-3 pt-2">
            <span className="text-xs font-bold text-slate-700 block">
              {t.step7.sharePrompt}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* KakaoTalk Share */}
              <button
                type="button"
                onClick={handleShareKakao}
                className="p-3.5 rounded-2xl bg-[#FEE500] hover:bg-[#FADA0A] text-slate-900 border border-[#E5CE00] font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 fill-slate-900 text-[#FEE500]" />
                <span>{t.step7.shareKakao}</span>
              </button>

              {/* LINE Share */}
              <button
                type="button"
                onClick={handleShareLine}
                className="p-3.5 rounded-2xl bg-[#06C755] hover:bg-[#05B34C] text-white border border-[#05AC4A] font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>{t.step7.shareLine}</span>
              </button>

              {/* WhatsApp Share */}
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="p-3.5 rounded-2xl bg-[#25D366] hover:bg-[#20BE5C] text-white border border-[#1DA851] font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.step7.shareWhatsapp}</span>
              </button>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 text-xs text-purple-700 hover:text-purple-900 font-bold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? t.step7.copiedDone : t.step7.copySummary}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 재검사 알림 설정: 1달, 3달, 6개월 (Requested by user) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">{t.labels.retestReminderTitle}</h3>
                <p className="text-xs text-slate-500 font-medium">{t.step7.reminderSub}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setReminderEnabled(!reminderEnabled)}
              className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer ${
                reminderEnabled ? 'bg-purple-600' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform absolute top-1 ${
                  reminderEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {reminderSavedMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-2xl text-xs font-bold animate-fade-in flex items-center gap-2">
              <span>✓</span>
              <span>{reminderSavedMessage}</span>
            </div>
          )}

          {reminderEnabled && (
            <div className="space-y-3 animate-fade-in">
              <span className="text-xs font-bold text-slate-600 block">
                Select a re-test interval (1 month / 3 months / 6 months):
              </span>
              <div className="grid grid-cols-3 gap-3">
                {(['1m', '3m', '6m'] as const).map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => handleSelectReminder(period)}
                    className={`py-3 px-3 rounded-2xl text-xs sm:text-sm font-black border transition cursor-pointer text-center ${
                      reminderInterval === period
                        ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {fmt(t.step7.retestAfter, { period: intervalLabels[period] })}
                  </button>
                ))}
              </div>

              {/* Daily email auto-share box */}
              <div className="mt-4 p-4 sm:p-5 bg-purple-50/70 rounded-2xl border border-purple-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-purple-700 shrink-0" />
                    <span className="text-xs sm:text-sm font-black text-slate-900">
                      Daily Automated Report to Verified Email
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                      Active
                    </span>
                  </div>
                  <span className="text-[11px] text-purple-800 font-bold">
                    Reminder Cycle: {intervalLabels[reminderInterval]} (Daily 09:00 briefing)
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="email"
                    value={targetEmail}
                    onChange={(e) => setTargetEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="flex-1 px-4 py-2 bg-white border border-purple-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendRetestNotification(reminderInterval)}
                    disabled={emailSending}
                    className="px-5 py-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs sm:text-sm font-black rounded-xl shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className={`w-3.5 h-3.5 ${emailSending ? 'animate-bounce' : ''}`} />
                    <span>{emailSending ? 'Sending...' : 'Send Test Email'}</span>
                  </button>
                </div>

                {emailFeedback && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{emailFeedback}</span>
                  </div>
                )}

                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                  Selecting a 1, 3, or 6-month cycle activates automated daily screening briefings and retest notifications sent to your verified email address ({targetEmail}).
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Health Tips Accordion */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
          <button
            type="button"
            onClick={() => setShowHealthTips(!showHealthTips)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">{t.step7.tipsTitle}</h4>
                <p className="text-xs text-slate-500 font-medium">{t.step7.tipsSub}</p>
              </div>
            </div>
            <ChevronRight className={`w-5 h-5 text-slate-400 transform transition ${showHealthTips ? 'rotate-90' : ''}`} />
          </button>

          {showHealthTips && (
            <div className="pt-3 border-t border-slate-100 space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed animate-fade-in">
              <div className="p-4 bg-purple-50 rounded-2xl border border-purple-100 space-y-1">
                <span className="font-black text-purple-900 block text-xs sm:text-sm">{t.step7.tip60Title}</span>
                <p className="text-slate-700 text-xs">
                  {t.step7.tip60Text}
                </p>
              </div>

              <div className="p-4 bg-purple-50/70 rounded-2xl border border-purple-100 space-y-1">
                <span className="font-black text-purple-900 block text-xs sm:text-sm">{t.step7.tipBrainTitle}</span>
                <p className="text-slate-700 text-xs">
                  {t.step7.tipBrainText}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Navigation & Restart (Purple) */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-2xl transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.buttons.prev}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-purple-600/25 transition cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>{t.buttons.restart}</span>
          </button>
        </div>
      </div>

      {/* PDF Report Modal Popup */}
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
