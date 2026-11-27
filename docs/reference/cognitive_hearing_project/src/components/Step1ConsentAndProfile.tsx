import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldCheck, 
  User, 
  HelpCircle, 
  Check,
  CheckSquare, 
  Square, 
  ArrowRight, 
  ArrowLeft,
  Baby, 
  Sparkles, 
  AlertCircle,
  Loader2,
  Mail,
  CheckCircle2,
  KeyRound,
  Clock,
  Send
} from 'lucide-react';
import { UserDemographics, AgeGroup, InfantMonthStage } from '../types';
import { LANGUAGE_LABELS } from './Navbar';
import { saveStep1Submission, sendEmailVerificationOtp, verifyEmailOtp } from '../lib/supabase';
import { sendEmailViaNodemailer } from '../lib/emailService';
import { getT, getOptionLabel, fmt } from '../utils/localize';

interface Step1Props {
  demographics: UserDemographics;
  onChange: (updated: UserDemographics) => void;
  onNext: (participantId?: string) => void;
  onPrev?: () => void;
  onSaveSupabase?: (demographics: UserDemographics) => Promise<string>;
}

export const Step1ConsentAndProfile: React.FC<Step1Props> = ({
  demographics,
  onChange,
  onNext,
  onPrev,
  onSaveSupabase = saveStep1Submission,
}) => {
  const isKo = demographics.language === 'ko';
  const t = getT(demographics.language);
  const label = (value: string) => getOptionLabel(demographics.language, value);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [participantId, setParticipantId] = useState<string | null>(null);

  // Email verification states
  const [emailInput, setEmailInput] = useState(demographics.email || '');
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [enteredCode, setEnteredCode] = useState('');
  const [countdown, setCountdown] = useState(180);
  const [backupCode, setBackupCode] = useState<string | null>(null);
  const [showBackupCode, setShowBackupCode] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccessMessage, setEmailSuccessMessage] = useState<string | null>(
    demographics.emailVerified ? (isKo ? '이메일 인증이 완료되었습니다.' : 'Email verification completed.') : null
  );
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);

  // Birthdate state initialized from demographics.birthdate or default
  const parseBirthdate = (bd?: string) => {
    if (bd && bd.includes('-')) {
      const parts = bd.split('-');
      return {
        y: parts[0] || '1955',
        m: parts[1] || '05',
        d: parts[2] || '10',
      };
    }
    return { y: '1955', m: '05', d: '10' };
  };

  const initialBirth = parseBirthdate(demographics.birthdate);
  const [yearInput, setYearInput] = useState(initialBirth.y);
  const [monthInput, setMonthInput] = useState(initialBirth.m);
  const [dayInput, setDayInput] = useState(initialBirth.d);
  const currentCalYear = new Date().getFullYear();

  // Sync state if demographics.birthdate changes from outside (e.g. initial load or parent reset)
  useEffect(() => {
    if (demographics.birthdate && demographics.birthdate.includes('-')) {
      const parts = demographics.birthdate.split('-');
      const y = parts[0];
      const m = parts[1];
      const d = parts[2];
      if (y && y.length === 4 && y !== yearInput) {
        setYearInput(y);
      }
      if (m && m !== monthInput) {
        setMonthInput(m);
      }
      if (d && d !== dayInput) {
        setDayInput(d);
      }
    }
  }, [demographics.birthdate]);

  const handleYearInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
    setYearInput(raw);
    const updatedBirth = `${raw}-${monthInput.padStart(2, '0')}-${dayInput.padStart(2, '0')}`;
    onChange({ ...demographics, birthdate: updatedBirth });
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify({ ...demographics, birthdate: updatedBirth }));
    } catch {}
  };

  const handleYearInputBlur = () => {
    let finalYear = yearInput.trim();
    if (!finalYear || finalYear.length < 4 || parseInt(finalYear, 10) < 1900 || parseInt(finalYear, 10) > currentCalYear) {
      finalYear = finalYear.length === 4 ? finalYear : '1955';
      setYearInput(finalYear);
    }
    const updatedBirth = `${finalYear}-${monthInput.padStart(2, '0')}-${dayInput.padStart(2, '0')}`;
    onChange({ ...demographics, birthdate: updatedBirth });
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify({ ...demographics, birthdate: updatedBirth }));
    } catch {}
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newM = e.target.value;
    setMonthInput(newM);
    const y = yearInput && yearInput.length === 4 ? yearInput : '1955';
    const updatedBirth = `${y}-${newM.padStart(2, '0')}-${dayInput.padStart(2, '0')}`;
    onChange({ ...demographics, birthdate: updatedBirth });
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify({ ...demographics, birthdate: updatedBirth }));
    } catch {}
  };

  const handleDayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newD = e.target.value;
    setDayInput(newD);
    const y = yearInput && yearInput.length === 4 ? yearInput : '1955';
    const updatedBirth = `${y}-${monthInput.padStart(2, '0')}-${newD.padStart(2, '0')}`;
    onChange({ ...demographics, birthdate: updatedBirth });
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify({ ...demographics, birthdate: updatedBirth }));
    } catch {}
  };

  // Sync email input and verified state if demographics change from parent or localStorage
  useEffect(() => {
    if (demographics.email && demographics.email !== emailInput && !isCodeSent) {
      setEmailInput(demographics.email);
    }
  }, [demographics.email, isCodeSent]);

  useEffect(() => {
    if (demographics.emailVerified) {
      setEmailSuccessMessage(isKo ? '이메일 인증이 완료되었습니다.' : 'Email verification completed.');
      setEmailError(null);
    }
  }, [demographics.emailVerified, isKo]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isCodeSent && countdown > 0 && !demographics.emailVerified) {
      timer = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isCodeSent, countdown, demographics.emailVerified]);

  const handleChangeEmail = () => {
    const updated: UserDemographics = {
      ...demographics,
      emailVerified: false,
    };
    onChange(updated);
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify(updated));
    } catch {
      // ignore
    }
    setIsCodeSent(false);
    setEnteredCode('');
    setEmailSuccessMessage(null);
    setEmailError(null);
  };

  const handleSendVerificationCode = async () => {
    const trimmed = emailInput.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError(isKo ? '유효한 이메일 주소(예: name@domain.com)를 입력해주세요.' : 'Please enter a valid email address (e.g. name@domain.com).');
      return;
    }
    setEmailError(null);
    setEmailSuccessMessage(null);
    setIsSendingCode(true);

    const localCode = Math.floor(100000 + Math.random() * 900000).toString();
    setBackupCode(localCode);
    setShowBackupCode(false);

    try {
      // 1. Send real email via local Nodemailer with Gmail
      const mailRes = await sendEmailViaNodemailer(trimmed, localCode);
      setIsCodeSent(true);
      setCountdown(180);
      setEnteredCode('');

      if (mailRes.success) {
        setEmailSuccessMessage(
          isKo
            ? `✉️ '${trimmed}' 주소로 6자리 인증코드가 Gmail(Nodemailer)을 통해 발송되었습니다. 메일함을 확인해주세요.`
            : `✉️ A 6-digit verification code has been sent to '${trimmed}' via Gmail (Nodemailer). Please check your inbox.`
        );
        const updated = { ...demographics, email: trimmed, emailVerified: false };
        onChange(updated);
        try { localStorage.setItem('ch_user_demographics', JSON.stringify(updated)); } catch {}
      } else if (mailRes.requiresConfig) {
        // GMAIL credentials need to be set in .env or Vercel Environment Variables
        setEmailSuccessMessage(
          isKo
            ? `✉️ '${trimmed}' 인증 절차가 시작되었습니다. (배포 환경에서 실제 메일 수신을 원하시면 Vercel 환경 변수에 GMAIL_USER와 GMAIL_APP_PASSWORD를 등록하세요. 현재는 하단 백업코드로 즉시 테스트 가능합니다.)`
            : `✉️ Verification initiated for '${trimmed}'. (For live Gmail delivery on Vercel, set GMAIL_USER and GMAIL_APP_PASSWORD in Vercel Environment Variables. You can use the backup code below to test now.)`
        );
        setShowBackupCode(true);
        const updated = { ...demographics, email: trimmed, emailVerified: false };
        onChange(updated);
        try { localStorage.setItem('ch_user_demographics', JSON.stringify(updated)); } catch {}
      } else {
        // If mail server failed, show error message but allow backup code
        setEmailError(
          isKo
            ? `메일 발송 실패: ${mailRes.error}`
            : `Email sending error: ${mailRes.error}`
        );
        setShowBackupCode(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send verification code';
      setEmailError(msg);
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    const code = enteredCode.trim();
    if (!code) {
      setEmailError(isKo ? '발송된 6자리 인증번호를 입력해주세요.' : 'Please enter the 6-digit verification code.');
      return;
    }
    if (countdown <= 0) {
      setEmailError(isKo ? '인증번호 유효시간(3분)이 만료되었습니다. 재발송을 눌러주세요.' : 'Verification code expired (3 mins). Please click resend.');
      return;
    }
    setIsVerifying(true);
    setEmailError(null);

    const markAsVerified = () => {
      setEmailError(null);
      setEmailSuccessMessage(isKo ? '✅ 이메일 인증이 성공적으로 완료되었습니다.' : '✅ Email verification completed successfully.');
      setIsCodeSent(false);
      setEnteredCode('');
      const updated: UserDemographics = {
        ...demographics,
        email: emailInput.trim(),
        emailVerified: true,
      };
      onChange(updated);
      try {
        localStorage.setItem('ch_user_demographics', JSON.stringify(updated));
      } catch {
        // ignore
      }
    };

    try {
      if (backupCode && code === backupCode) {
        markAsVerified();
      } else {
        // Also check Supabase as secondary
        const res = await verifyEmailOtp(emailInput.trim(), code);
        if (res.success) {
          markAsVerified();
        } else {
          setEmailError(
            isKo
              ? '인증번호 6자리가 일치하지 않습니다. 다시 확인해주세요.'
              : 'The 6-digit verification code does not match. Please verify and try again.'
          );
        }
      }
    } catch (err: unknown) {
      if (backupCode && code === backupCode) {
        markAsVerified();
      } else {
        const msg = err instanceof Error ? err.message : 'Verification failed';
        setEmailError(msg);
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const educationOptions = [
    '미취학 또는 해당 없음',
    '초등학교 졸업 이하',
    '중학교 졸업',
    '고등학교 졸업',
    '전문대학 또는 대학교 재학',
    '전문대학 또는 대학교 졸업',
    '대학원 재학 또는 졸업',
  ];

  const economicOptions = [
    '매우 여유로움',
    '다소 여유로움',
    '보통',
    '다소 부담스러움',
    '매우 부담스러움',
  ];

  const deviceUsageOptions = [
    '보청기를 사용하고 있음',
    '음성증폭기를 사용하고 있음',
    '보청기와 음성증폭기를 모두 사용하고 있음',
    '사용한 적은 있으나 현재는 사용하지 않음',
    '사용한 적 없음',
    '잘 모르겠음',
  ];

  const purchaseIntentOptions = [
    '구매할 의향이 있음',
    '제품 및 가격을 비교한 후 결정하고 싶음',
    '전문가 상담 후 결정하고 싶음',
    '현재는 구매 계획이 없음',
    '이미 보청기를 사용하고 있음',
    '잘 모르겠음',
    '응답하고 싶지 않음',
  ];

  const purchaseTimelineOptions = [
    '가능한 한 빨리',
    '1~3개월 이내',
    '3~6개월 이내',
    '6개월 이후',
    '아직 정하지 않음',
  ];

  const factorOptions = [
    '가격',
    '음질 및 음성 명료도',
    '착용감 및 무게',
    '디자인 및 외관',
    '눈에 잘 띄지 않는 형태',
    '스마트폰 연동',
    '배터리 지속 시간',
    '충전 편의성',
    '소음 감소 기능',
    '사용 편의성',
    '전문가의 추천',
    '사후관리 및 보증',
    '기타',
    '아직 고려하지 않음',
  ];

  const budgetOptions = [
    '예산을 아직 정하지 않음',
    '30만 원 미만',
    '30만~60만 원 미만',
    '60만~100만 원 미만',
    '100만~200만 원 미만',
    '200만 원 이상',
    '응답하고 싶지 않음',
  ];

  const handleToggleFactor = (factor: string) => {
    let current = [...demographics.importantFactors];
    if (factor === '아직 고려하지 않음') {
      current = current.includes(factor) ? [] : ['아직 고려하지 않음'];
    } else {
      current = current.filter((f) => f !== '아직 고려하지 않음');
      if (current.includes(factor)) {
        current = current.filter((f) => f !== factor);
      } else {
        current.push(factor);
      }
    }
    onChange({ ...demographics, importantFactors: current });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demographics.consentTerms) {
      setErrorMessage(t.step1.errors.consentRequired);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!demographics.name.trim()) {
      setErrorMessage(t.step1.errors.nameRequired);
      window.scrollTo({ top: 200, behavior: 'smooth' });
      return;
    }
    const finalYear = yearInput.trim() || '1955';
    const finalBirthdate = demographics.birthdate && demographics.birthdate.length >= 8 
      ? demographics.birthdate 
      : `${finalYear}-${monthInput.padStart(2, '0')}-${dayInput.padStart(2, '0')}`;

    if (!finalBirthdate) {
      setErrorMessage(t.step1.errors.birthdateRequired);
      window.scrollTo({ top: 300, behavior: 'smooth' });
      return;
    }
    if (!demographics.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(demographics.email.trim())) {
      setErrorMessage(isKo ? '결과 리포트 및 재검사 알림을 수신할 본인 이메일 주소를 올바르게 입력해주세요.' : 'Please enter a valid email address to receive reports and retest reminders.');
      window.scrollTo({ top: 350, behavior: 'smooth' });
      return;
    }
    if (!demographics.emailVerified) {
      setErrorMessage(isKo ? '이메일 인증을 완료해주세요. (인증번호 발송 후 6자리 인증코드를 확인해야 합니다.)' : 'Please complete email verification (enter the 6-digit code sent to your inbox).');
      window.scrollTo({ top: 350, behavior: 'smooth' });
      return;
    }
    if (!demographics.education) {
      setErrorMessage(t.step1.errors.educationRequired);
      return;
    }
    if (!demographics.economicStatus) {
      setErrorMessage(t.step1.errors.economicRequired);
      return;
    }
    if (!demographics.hearingDeviceUsage) {
      setErrorMessage(t.step1.errors.deviceRequired);
      return;
    }
    if (!demographics.purchaseIntent) {
      setErrorMessage(t.step1.errors.intentRequired);
      return;
    }
    if (!demographics.purchaseTimeline) {
      setErrorMessage(t.step1.errors.timelineRequired);
      return;
    }
    if (!demographics.importantFactors || demographics.importantFactors.length === 0) {
      setErrorMessage(t.step1.errors.factorsRequired);
      return;
    }
    if (!demographics.budget) {
      setErrorMessage(t.step1.errors.budgetRequired);
      return;
    }

    const submissionDemographics: UserDemographics = {
      ...demographics,
      birthdate: finalBirthdate,
    };
    onChange(submissionDemographics);
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify(submissionDemographics));
    } catch {}

    setErrorMessage('');
    setIsSaving(true);
    try {
      const id = await onSaveSupabase(submissionDemographics);
      setParticipantId(id);
      // Persist participant id so later steps can link their results
      try {
        localStorage.setItem('ch_participant_id', id);
      } catch {
        // localStorage may be unavailable in some environments
      }
      onNext(id);
    } catch (err) {
      console.error('[Step1] Supabase save failed:', err);
      setErrorMessage(t.step1.errors.saveFailed);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSaving(false);
    }
  };

  const langInfo = LANGUAGE_LABELS[demographics.language] || LANGUAGE_LABELS.ko;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-in relative z-10">
      {/* Top Banner Guide with Selected Language Badge */}
      <div className="bg-linear-to-r from-[#0b0c16] via-purple-950/40 to-[#0b0c16] rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-purple-900/40 relative overflow-hidden backdrop-blur-xl">
        <div className="absolute right-0 top-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-950/80 text-purple-300 text-xs font-bold border border-purple-800/50">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Technology & Bio Healthcare • {t.step1.topTag}</span>
            </span>
            {onPrev && (
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-bold border border-zinc-700 transition cursor-pointer"
              >
                <span>{langInfo.flag} {t.langNames[demographics.language]}</span>
                <span className="text-[11px] text-amber-300/80">{t.step1.changeLangTag}</span>
              </button>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {t.step1.title}
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed font-medium">
            {t.step1.subtitle}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Error notification banner */}
        {errorMessage && (
          <div className="p-4 bg-rose-950/60 border border-rose-800 text-rose-200 rounded-2xl flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
            <p className="text-sm font-black">{errorMessage}</p>
          </div>
        )}

        {/* 1. 개인정보 수집 및 이용 동의 (필수 조건) - 화이트 박스 */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 text-slate-800">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">{t.step1.consentTitle}</h2>
                <p className="text-xs text-slate-500 font-medium">{t.step1.consentSub}</p>
              </div>
            </div>
            <span className="text-xs font-black text-rose-600 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full">
              {t.step1.requiredBadge}
            </span>
          </div>

          <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-slate-700 space-y-2.5 leading-relaxed border border-slate-200">
            <p className="font-black text-slate-900">{t.step1.purposeIntro}</p>
            <ol className="list-decimal list-inside space-y-1.5 text-slate-600 font-medium pl-1 text-xs">
              <li>{t.step1.purpose1}</li>
              <li>{t.step1.purpose2}</li>
              <li>{t.step1.purpose3}</li>
              <li>{t.step1.purpose4}</li>
              <li>{t.step1.purpose5}</li>
              <li>{t.step1.purpose6}</li>
            </ol>
            <p className="text-[11px] text-slate-400 pt-1 font-medium">
              {t.step1.refusalNote}
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-2xl transition hover:bg-slate-50 border border-transparent hover:border-slate-200">
              <button
                type="button"
                onClick={() => onChange({ ...demographics, consentTerms: !demographics.consentTerms })}
                className="mt-0.5 focus:outline-hidden cursor-pointer"
              >
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors shrink-0 border ${
                    demographics.consentTerms
                      ? 'bg-purple-600 border-purple-600 text-white shadow-xs'
                      : 'bg-white border-slate-300 group-hover:border-slate-400'
                  }`}
                >
                  {demographics.consentTerms && <Check className="w-3.5 h-3.5 stroke-3 text-white" />}
                </div>
              </button>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {t.step1.termsLabel}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.step1.termsDesc}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-2xl transition hover:bg-slate-50 border border-transparent hover:border-slate-200">
              <button
                type="button"
                onClick={() => onChange({ ...demographics, consentResearch: !demographics.consentResearch })}
                className="mt-0.5 focus:outline-hidden cursor-pointer"
              >
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors shrink-0 border ${
                    demographics.consentResearch
                      ? 'bg-purple-600 border-purple-600 text-white shadow-xs'
                      : 'bg-white border-slate-300 group-hover:border-slate-400'
                  }`}
                >
                  {demographics.consentResearch && <Check className="w-3.5 h-3.5 stroke-3 text-white" />}
                </div>
              </button>
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-900">
                  {t.step1.researchLabel}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.step1.researchDesc}
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* 2. 대상자 선택 및 기본 인적사항 - 화이트 박스 */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 text-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-black text-slate-900">{t.step1.subjectTitle}</h2>
                <p className="text-xs text-slate-500 font-medium">{t.step1.subjectSub}</p>
              </div>
            </div>

            {/* Authentication / Verification Status Badge */}
            {demographics.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-black shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{t.step1.authDone}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>{t.step1.authPending}</span>
              </span>
            )}
          </div>

          {/* User Authentication Status Banner */}
          {demographics.emailVerified ? (
            <div className="p-4 bg-emerald-50/90 border border-emerald-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-emerald-950">
                      {t.step1.authDone}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-200/90 text-emerald-900">
                      {t.step1.activeSession}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800 font-medium mt-0.5">
                    {t.step1.verifiedEmail}
                    <strong className="text-emerald-950 font-bold underline">{demographics.email}</strong>
                    <span className="text-emerald-700 ml-1.5 text-[11px]">
                      {t.step1.retestScheduled}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleChangeEmail}
                className="self-start sm:self-center px-3.5 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-xl text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
              >
                {t.step1.emailChange}
              </button>
            </div>
          ) : (
            <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl flex items-center gap-3 text-xs text-amber-900 animate-fade-in">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="flex-1">
                <p className="font-bold">
                  {t.step1.accountNotAuth}
                </p>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  {t.step1.accountNotAuthDesc}
                </p>
              </div>
            </div>
          )}

          {/* Age Group Selector Tabs */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t.step1.subjectType} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'infant' as AgeGroup, label: t.step1.infantLabel, sub: t.step1.infantSub, icon: Baby },
                { key: 'adolescent' as AgeGroup, label: t.step1.adolescentLabel, sub: t.step1.selfSub, icon: User },
                { key: 'adult' as AgeGroup, label: t.step1.adultLabel, sub: t.step1.selfSub, icon: User },
              ].map((grp) => {
                const isSelected = demographics.ageGroup === grp.key;
                return (
                  <button
                    key={grp.key}
                    type="button"
                    onClick={() => onChange({ ...demographics, ageGroup: grp.key })}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-md ring-2 ring-purple-600/30'
                        : 'border-slate-200 bg-slate-50 hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-sm text-slate-900">{grp.label}</span>
                      <grp.icon className={`w-4 h-4 ${isSelected ? 'text-purple-600' : 'text-slate-400'}`} />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">{grp.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* If Infant: Month Stage selection */}
          {demographics.ageGroup === 'infant' && (
            <div className="bg-purple-50 border border-purple-200 p-4 rounded-2xl space-y-2">
              <label className="block text-xs font-bold text-purple-900">
                {t.step1.infantStage} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {(['4-6', '9-12', '18-24', '30-36', '42-48', '54-60', '66-71'] as InfantMonthStage[]).map((stage) => {
                  const isCur = demographics.infantMonthStage === stage;
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => onChange({ ...demographics, infantMonthStage: stage })}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        isCur
                          ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {fmt(t.step1.monthUnit, { stage })}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Name, Gender, Birthdate Grid */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_0.85fr_1.45fr] gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {demographics.ageGroup === 'infant' ? t.step1.nameInfant : t.step1.name} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={demographics.name}
                onChange={(e) => onChange({ ...demographics, name: e.target.value })}
                placeholder={t.step1.namePlaceholder}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600/30 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.step1.gender} <span className="text-rose-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['남성', '여성'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChange({ ...demographics, gender: g })}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      demographics.gender === g
                        ? 'border-purple-600 bg-purple-600 text-white shadow-md'
                        : 'border-slate-300 text-slate-700 bg-slate-50 hover:bg-slate-100 hover:border-slate-400'
                    }`}
                  >
                    {label(g)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.step1.birthdate} <span className="text-rose-500">*</span> <span className="text-[11px] text-purple-700 font-semibold">{t.step1.birthYearHint}</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={yearInput}
                  onChange={handleYearInputChange}
                  onBlur={handleYearInputBlur}
                  placeholder={t.step1.birthYearPlaceholder}
                  className="w-full px-2 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:bg-white focus:border-purple-600 focus:ring-2 focus:ring-purple-200 text-center transition"
                  title={t.step1.birthYearTitle}
                />
                <select
                  value={monthInput}
                  onChange={handleMonthChange}
                  className="w-full px-1.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:bg-white focus:border-purple-600 text-center cursor-pointer"
                >
                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                    <option key={m} value={m}>{m}{t.step1.monthLabel}</option>
                  ))}
                </select>
                <select
                  value={dayInput}
                  onChange={handleDayChange}
                  className="w-full px-1.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:bg-white focus:border-purple-600 text-center cursor-pointer"
                >
                  {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((d) => (
                    <option key={d} value={d}>{d}{t.step1.dayUnit}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Email input and verification section */}
          <div className="p-4 sm:p-5 bg-purple-50/70 rounded-2xl border border-purple-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-purple-700 shrink-0" />
                <label className="text-xs sm:text-sm font-black text-slate-900">
                  {t.step1.emailLabel} <span className="text-rose-500">*</span>
                </label>
              </div>
              {demographics.emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  {t.step1.emailVerified}
                </span>
              ) : (
                <span className="text-[11px] text-purple-700 font-bold">
                  {t.step1.emailVerifiedDesc}
                </span>
              )}
            </div>

            {/* Email input + Send code button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="email"
                  value={emailInput}
                  disabled={demographics.emailVerified}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmailInput(val);
                    setEmailError(null);
                    const updated = {
                      ...demographics,
                      email: val,
                      emailVerified: false,
                    };
                    onChange(updated);
                    try {
                      localStorage.setItem('ch_user_demographics', JSON.stringify(updated));
                    } catch {}
                  }}
                  placeholder={t.step1.emailPlaceholder}
                  className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500 transition ${
                    demographics.emailVerified ? 'border-emerald-400 bg-emerald-50/40 text-emerald-950 font-bold' : 'border-slate-300'
                  }`}
                />
                {demographics.emailVerified && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3.5 top-3" />
                )}
              </div>

              <button
                type="button"
                disabled={isSendingCode || (!demographics.emailVerified && !emailInput.trim())}
                onClick={demographics.emailVerified ? handleChangeEmail : handleSendVerificationCode}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer flex items-center justify-center gap-1.5 shrink-0 ${
                  demographics.emailVerified
                    ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 shadow-xs'
                    : 'bg-purple-600 hover:bg-purple-700 text-white shadow-sm'
                } disabled:opacity-50`}
              >
                {demographics.emailVerified ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Send className={`w-3.5 h-3.5 ${isSendingCode ? 'animate-bounce' : ''}`} />
                )}
                <span>
                  {isSendingCode 
                    ? t.step1.emailSending 
                    : isCodeSent 
                      ? t.step1.emailResend 
                      : demographics.emailVerified 
                        ? t.step1.emailChange 
                        : t.step1.emailSend}
                </span>
              </button>
            </div>

            {/* If verified, show authenticated account confirmation pill */}
            {demographics.emailVerified && (
              <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-bold animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  ✓ {t.step1.authDone} ({demographics.email}): {t.step1.activeSession}
                </span>
              </div>
            )}

            {/* Verification code input row if sent and not verified */}
            {isCodeSent && !demographics.emailVerified && (
              <div className="p-3 bg-white rounded-xl border border-purple-200 space-y-2 animate-fade-in">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                    {t.step1.enterOtpHint}
                  </span>
                  <span className="font-bold text-rose-600 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {Math.floor(countdown / 60)}:{String(countdown % 60).padStart(2, '0')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={enteredCode}
                    onChange={(e) => setEnteredCode(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder={t.step1.otpPlaceholder}
                    className="flex-1 px-4 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-bold tracking-widest text-slate-900 focus:bg-white focus:border-purple-600 text-center"
                  />
                  <button
                    type="button"
                    disabled={isVerifying || enteredCode.length < 4}
                    onClick={handleVerifyCode}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-black transition cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {isVerifying ? t.step1.otpVerifying : t.step1.otpVerify}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <span>{t.step1.otpSpamHint}</span>
                  {backupCode && (
                    <button
                      type="button"
                      onClick={() => setShowBackupCode(!showBackupCode)}
                      className="text-purple-600 hover:text-purple-800 font-bold underline cursor-pointer text-[11px]"
                    >
                      {showBackupCode
                        ? `Backup: ${backupCode}`
                        : t.step1.showBackupCode}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Feedback Alerts */}
            {emailSuccessMessage && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{emailSuccessMessage}</span>
              </div>
            )}

            {emailError && (
              <div className="p-2.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-xl text-xs font-bold flex items-center gap-2 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{emailError}</span>
              </div>
            )}
          </div>

          {/* Education & Economic Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.step1.education} <span className="text-rose-500">*</span>
              </label>
              <select
                value={demographics.education}
                onChange={(e) => onChange({ ...demographics, education: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600/30 transition"
              >
                {educationOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-white text-slate-900">
                    {label(opt)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  {t.step1.economic} <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-500 font-bold">{t.step1.economicHint}</span>
              </div>
              <select
                value={demographics.economicStatus}
                onChange={(e) => onChange({ ...demographics, economicStatus: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-600/30 transition"
              >
                {economicOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-white text-slate-900">
                    {label(opt)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. 보청기 및 청각 보조기기 정보 - 화이트 박스 */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 text-slate-800">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">{t.step1.deviceTitle}</h2>
              <p className="text-xs text-slate-500 font-medium">{t.step1.deviceSub}</p>
            </div>
          </div>

          {/* 5.1 현재 사용 여부 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t.step1.q51} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {deviceUsageOptions.map((opt) => {
                const isSelected = demographics.hearingDeviceUsage === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange({ ...demographics, hearingDeviceUsage: opt })}
                    className={`p-3 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50 text-purple-900 ring-2 ring-purple-600/30 font-black shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {label(opt)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5.2 보청기 구매 의향 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t.step1.q52} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {purchaseIntentOptions.map((opt) => {
                const isSelected = demographics.purchaseIntent === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange({ ...demographics, purchaseIntent: opt })}
                    className={`p-3 rounded-xl text-xs font-bold border text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50 text-purple-900 ring-2 ring-purple-600/30 font-black shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {label(opt)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5.3 구매 고려 시기 */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              {t.step1.q53} <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {purchaseTimelineOptions.map((opt) => {
                const isSelected = demographics.purchaseTimeline === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange({ ...demographics, purchaseTimeline: opt })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-600 text-white shadow-md font-black'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {label(opt)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5.4 중요 요소 (복수 선택) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700">
                {t.step1.q54} <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-500 font-bold">{fmt(t.step1.selectedCount, { n: demographics.importantFactors.length })}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {factorOptions.map((factor) => {
                const isSelected = demographics.importantFactors.includes(factor);
                return (
                  <button
                    key={factor}
                    type="button"
                    onClick={() => handleToggleFactor(factor)}
                    className={`p-2.5 rounded-xl text-xs font-semibold border text-left transition flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50 text-purple-900 font-black ring-2 ring-purple-600/30'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{label(factor)}</span>
                    <span className={`w-3.5 h-3.5 rounded-sm flex items-center justify-center text-[10px] ${
                      isSelected ? 'bg-purple-600 text-white' : 'border border-slate-300'
                    }`}>
                      {isSelected ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5.5 구매 예산 */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-700">
                {t.step1.q55} <span className="text-rose-500">*</span>
              </label>
              <div className="inline-flex rounded-xl p-0.5 bg-slate-200 border border-slate-300 text-xs font-black shrink-0">
                {(['양쪽 귀 기준', '한쪽 귀 기준'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => onChange({ ...demographics, budgetScope: scope })}
                    className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                      demographics.budgetScope === scope
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label(scope)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {budgetOptions.map((opt) => {
                const isSelected = demographics.budget === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChange({ ...demographics, budget: opt })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-600 text-white font-black shadow-md'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {label(opt)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Navigation Buttons (Purple) */}
        <div className="flex items-center justify-between pt-2">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs sm:text-sm rounded-2xl border border-zinc-800 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.step1.changeLangBtn}</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-linear-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-bold text-sm sm:text-base rounded-2xl shadow-xl shadow-purple-950/60 border border-purple-400/30 transition active:scale-[0.99] cursor-pointer ml-auto disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.common.saving}</span>
              </>
            ) : (
              <>
                <span>{t.step1.nextBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};