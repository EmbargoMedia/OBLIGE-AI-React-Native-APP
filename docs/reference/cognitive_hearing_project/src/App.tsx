/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Navbar } from './components/Navbar';
import { AutoTranslateProvider } from './components/AutoTranslateProvider';
import { Step0LanguageSelection, LANGUAGES_ORDERED } from './components/Step0LanguageSelection';
import { Step1ConsentAndProfile } from './components/Step1ConsentAndProfile';
import { Step2HearingQuestionnaire } from './components/Step2HearingQuestionnaire';
import { Step3SoundScreening } from './components/Step3SoundScreening';
import { Step4CognitiveScreening } from './components/Step4CognitiveScreening';
import { Step5IntegratedReport } from './components/Step5IntegratedReport';
import { Step6CareInstitutions } from './components/Step6CareInstitutions';
import { Step7ShareAndFollowup } from './components/Step7ShareAndFollowup';
import { 
  UserDemographics, 
  SoundScreeningResult, 
  CognitiveClockResult, 
  CognitivePatternResult, 
  CognitiveMemoryResult,
  Language
} from './types';
import { calculateAssessmentSummary } from './utils/scoring';
import { getT } from './utils/localize';
import { saveStep1Submission, saveStep2Responses, saveStep3Responses, saveStep4CognitiveResults } from './lib/supabase';

const initialDemographics: UserDemographics = {
  language: 'en',
  name: '',
  gender: '남성',
  birthdate: '1955-05-10',
  ageGroup: 'adult',
  infantMonthStage: '4-6',
  education: '고등학교 졸업',
  economicStatus: '보통',
  hearingDeviceUsage: '사용한 적 없음',
  deviceUsageDetails: {
    duration: '',
    frequency: '',
    satisfaction: '',
    discomfort: '',
  },
  purchaseIntent: '제품 및 가격을 비교한 후 결정하고 싶음',
  purchaseTimeline: '1~3개월 이내',
  importantFactors: ['음질 및 음성 명료도', '착용감 및 무게', '가격', '전문가의 추천'],
  budget: '100만~200만 원 미만',
  budgetScope: '양쪽 귀 기준',
  consentTerms: false,
  consentResearch: false,
  email: '',
  emailVerified: false,
};

export default function App() {
  // Step 0: Language selection, 1: Demographics, 2: Questionnaire, 3: Sound test, 4: Cognitive test, 5: Result, 6: Clinics, 7: Share
  const [currentStep, setCurrentStep] = useState<number>(0);
  
  // Data states (persisted across page navigation & refresh)
  const [demographics, setDemographics] = useState<UserDemographics>(() => {
    try {
      const stored = localStorage.getItem('ch_user_demographics');
      if (stored) {
        const parsed = JSON.parse(stored);
        const validBirth = (parsed.birthdate && parsed.birthdate.length >= 8 && parsed.birthdate.includes('-'))
          ? parsed.birthdate
          : '1955-05-10';
        return { ...initialDemographics, ...parsed, birthdate: validBirth };
      }
    } catch {
      // ignore
    }
    return initialDemographics;
  });
  const t = getT(demographics.language);

  // Automatically save demographics to localStorage on every change
  React.useEffect(() => {
    try {
      localStorage.setItem('ch_user_demographics', JSON.stringify(demographics));
    } catch {
      // ignore
    }
  }, [demographics]);

  // Keep the browser tab and social preview metadata in the selected language.
  React.useEffect(() => {
    document.title = t.meta.title;
    document
      .querySelectorAll('meta[name="description"], meta[property="og:description"]')
      .forEach((meta) => meta.setAttribute('content', t.meta.description));
    document
      .querySelectorAll('meta[property="og:title"]')
      .forEach((meta) => meta.setAttribute('content', t.meta.title));
  }, [t.meta.title, t.meta.description]);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<Record<number, string>>({});
  const [soundResults, setSoundResults] = useState<SoundScreeningResult[]>([]);
  const [clockResult, setClockResult] = useState<CognitiveClockResult | null>(null);
  const [patternResult, setPatternResult] = useState<CognitivePatternResult | undefined>(undefined);
  const [memoryResult, setMemoryResult] = useState<CognitiveMemoryResult | undefined>(undefined);

  // Participant id created on Step 1 Supabase submit; carried forward to link later results
  const [participantId, setParticipantId] = useState<string | null>(null);

  // Restore participant id from localStorage on mount (e.g. page refresh mid-flow)
  React.useEffect(() => {
    try {
      const stored = localStorage.getItem('ch_participant_id');
      if (stored && !participantId) setParticipantId(stored);
    } catch {
      // ignore
    }
  }, [participantId]);

  // Broadcast content height to parent window when embedded in an iframe (e.g. Imweb/Wix/WordPress)
  React.useEffect(() => {
    if (typeof window === 'undefined' || window.self === window.top) return;

    const reportHeight = () => {
      try {
        const height = Math.max(
          document.body.scrollHeight,
          document.documentElement.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.offsetHeight
        );
        window.parent.postMessage({ type: 'OBLIGE_RESIZE', height }, '*');
      } catch {
        // ignore cross-origin restrictions
      }
    };

    reportHeight();
    const tId = setTimeout(reportHeight, 350);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      observer = new ResizeObserver(() => {
        reportHeight();
      });
      observer.observe(document.body);
    }

    return () => {
      clearTimeout(tId);
      observer?.disconnect();
    };
  }, [currentStep]);

  // Questionnaire change handler
  const handleAnswerChange = (questionId: number, answer: string) => {
    setQuestionnaireAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const handleSetAllAnswers = (answers: Record<number, string>) => {
    setQuestionnaireAnswers(answers);
  };

  const handleSelectLanguage = (lang: Language) => {
    if (lang === demographics.language) return;
    setDemographics((prev) => ({ ...prev, language: lang }));
  };

  // Assessment summary computation with enterprise clinical metrics
  const summary = useMemo(() => {
    return calculateAssessmentSummary(
      demographics.ageGroup,
      questionnaireAnswers,
      soundResults,
      clockResult,
      memoryResult?.score,
      patternResult?.isCorrect,
      patternResult,
      memoryResult,
      demographics.language
    );
  }, [
    demographics.ageGroup,
    demographics.language,
    questionnaireAnswers,
    soundResults,
    clockResult,
    memoryResult,
    patternResult,
  ]);

  const handleRestart = () => {
    setQuestionnaireAnswers({});
    setSoundResults([]);
    setClockResult(null);
    setPatternResult(undefined);
    setMemoryResult(undefined);
    setCurrentStep(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AutoTranslateProvider language={demographics.language}>
      <div className="min-h-screen bg-black text-slate-100 flex flex-col font-sans selection:bg-purple-900 selection:text-purple-100">
        {/* Top Header */}
        <Navbar
          currentStep={currentStep}
          onSelectStep={(step) => {
            setCurrentStep(step);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          isConsentGiven={demographics.consentTerms}
          selectedLanguage={demographics.language}
          onSetLanguage={handleSelectLanguage}
          onResetToKorean={() => {
            setCurrentStep(0);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

      {/* Main Content Area - Inner assessment cards are white against the black canvas */}
      <main className="flex-1 py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          {currentStep === 0 && (
            <Step0LanguageSelection
              selectedLanguage={demographics.language}
              onSelectLanguage={handleSelectLanguage}
              onNext={() => {
                setCurrentStep(1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 1 && (
            <Step1ConsentAndProfile
              demographics={demographics}
              onChange={setDemographics}
              onSaveSupabase={saveStep1Submission}
              onNext={(pid) => {
                setParticipantId(pid ?? null);
                setCurrentStep(2);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(0);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 2 && (
            <Step2HearingQuestionnaire
              demographics={demographics}
              answers={questionnaireAnswers}
              onAnswerChange={handleAnswerChange}
              onSetAllAnswers={handleSetAllAnswers}
              participantId={participantId ?? undefined}
              onSaveSupabase={(pid, answers) =>
                saveStep2Responses(pid, answers, {
                  ageGroup: demographics.ageGroup,
                  language: demographics.language,
                })
              }
              onNext={(pid) => {
                setCurrentStep(3);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 3 && (
            <Step3SoundScreening
              results={soundResults}
              onSaveResults={setSoundResults}
              participantId={participantId ?? undefined}
              onSaveSupabase={(pid, results) =>
                saveStep3Responses(pid, results)
              }
              language={demographics.language}
              onNext={(pid) => {
                setCurrentStep(4);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(2);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 4 && (
            <Step4CognitiveScreening
              clockResult={clockResult}
              onSaveClock={setClockResult}
              patternResult={patternResult}
              onSavePattern={setPatternResult}
              memoryResult={memoryResult}
              onSaveMemory={setMemoryResult}
              participantId={participantId ?? undefined}
              onSaveSupabase={(input) =>
                saveStep4CognitiveResults(input)
              }
              language={demographics.language}
              onNext={(pid) => {
                setCurrentStep(5);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(3);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 5 && (
            <Step5IntegratedReport
              demographics={demographics}
              summary={summary}
              soundResults={soundResults}
              clockResult={clockResult}
              patternResult={patternResult ?? null}
              memoryResult={memoryResult ?? null}
              questionnaireAnswers={questionnaireAnswers}
              participantId={participantId ?? undefined}
              language={demographics.language}
              onNext={() => {
                setCurrentStep(6);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(4);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoToInstitutions={() => {
                setCurrentStep(6);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onGoToShare={() => {
                setCurrentStep(7);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 6 && (
            <Step6CareInstitutions
              language={demographics.language}
              participantId={participantId ?? undefined}
              onNext={() => {
                setCurrentStep(7);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onPrev={() => {
                setCurrentStep(5);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentStep === 7 && (
            <Step7ShareAndFollowup
              demographics={demographics}
              summary={summary}
              soundResults={soundResults}
              clockResult={clockResult}
              patternResult={patternResult ?? null}
              memoryResult={memoryResult ?? null}
              questionnaireAnswers={questionnaireAnswers}
              language={demographics.language}
              onPrev={() => {
                setCurrentStep(6);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onRestart={handleRestart}
              participantId={participantId ?? undefined}
              onShare={(text) => {
                navigator.clipboard.writeText(text);
                try {
                  const kakaoUrl = `https://story.kakao.com/share?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`;
                  window.open(kakaoUrl, '_blank', 'width=600,height=500');
                } catch {
                  // Fallback
                }
              }}
            />
          )}
        </div>
      </main>

      {/* Footer - EMBARGO MEDIA Copyright (Dark theme for black background) */}
      <footer className="bg-zinc-950 border-t border-zinc-900 py-6 px-4 text-center text-xs text-zinc-400 print:hidden">
        <div className="max-w-7xl mx-auto">
          <p className="text-zinc-400 font-medium tracking-tight">
            {t.footer.copyright}
          </p>
        </div>
      </footer>
      </div>
    </AutoTranslateProvider>
  );
}
