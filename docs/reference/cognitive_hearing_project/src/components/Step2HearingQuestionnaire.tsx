import React, { useMemo, useState } from 'react';
import { 
  Activity, 
  ExternalLink, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  FileCheck2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { UserDemographics } from '../types';
import { 
  INFANT_QUESTIONNAIRE_MAP, 
  ADOLESCENT_QUESTIONNAIRE, 
  ADULT_QUESTIONNAIRE 
} from '../data/questionnaires';
import { saveStep2Responses } from '../lib/supabase';
import { getT, getOptionLabel, fmt, localizeQuestionnaire } from '../utils/localize';

interface Step2Props {
  demographics: UserDemographics;
  answers: Record<number, string>;
  onAnswerChange: (questionId: number, answer: string) => void;
  onSetAllAnswers?: (answers: Record<number, string>) => void;
  onNext: (participantId?: string) => void;
  onPrev: () => void;
  participantId?: string;
  onSaveSupabase?: (participantId: string, answers: Record<number, string>) => Promise<void>;
}

export const Step2HearingQuestionnaire: React.FC<Step2Props> = ({
  demographics,
  answers,
  onAnswerChange,
  onSetAllAnswers,
  onNext,
  onPrev,
  participantId,
  onSaveSupabase = saveStep2Responses,
}) => {
  const t = getT(demographics.language);
  const label = (value: string) => getOptionLabel(demographics.language, value);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const baseStage = useMemo(() => {
    if (demographics.ageGroup === 'infant') {
      return INFANT_QUESTIONNAIRE_MAP[demographics.infantMonthStage] || INFANT_QUESTIONNAIRE_MAP['4-6'];
    }
    if (demographics.ageGroup === 'adolescent') {
      return ADOLESCENT_QUESTIONNAIRE;
    }
    return ADULT_QUESTIONNAIRE;
  }, [demographics.ageGroup, demographics.infantMonthStage]);

  const currentStage = useMemo(
    () => localizeQuestionnaire(demographics.language, baseStage),
    [demographics.language, baseStage]
  );

  // Subdomain grouping for adult
  const groupedQuestions = useMemo(() => {
    if (demographics.ageGroup !== 'adult') {
      return { [t.step2.basicQuestions]: currentStage.questions };
    }
    const map: Record<string, typeof currentStage.questions> = {};
    currentStage.questions.forEach((q) => {
      const sub = q.subdomain || t.step2.general;
      if (!map[sub]) map[sub] = [];
      map[sub].push(q);
    });
    return map;
  }, [demographics.ageGroup, currentStage, t.step2.basicQuestions, t.step2.general]);

  // Required questions logic
  const requiredQuestions = useMemo(() => {
    return currentStage.questions.filter((q) => {
      if (q.dependsOn) {
        const parentAns = answers[q.dependsOn.questionId];
        return parentAns === q.dependsOn.expectedAnswer;
      }
      return true;
    });
  }, [currentStage, answers]);

  const unansweredQuestions = useMemo(() => {
    return requiredQuestions.filter((q) => !answers[q.id]);
  }, [requiredQuestions, answers]);

  const totalQuestions = requiredQuestions.length;
  const answeredCount = totalQuestions - unansweredQuestions.length;
  const progressPercent = Math.min(100, Math.round((answeredCount / totalQuestions) * 100));

  const handleNextWithValidation = async () => {
    if (unansweredQuestions.length > 0) {
      setErrorMessage(fmt(t.step2.errUnanswered, { n: unansweredQuestions.length }));
      window.scrollTo({ top: 120, behavior: 'smooth' });
      return;
    }
    if (!participantId) {
      setErrorMessage(t.step2.errNoParticipant);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrorMessage('');
    setIsSaving(true);
    try {
      await onSaveSupabase(participantId, answers);
      onNext(participantId);
    } catch (err) {
      console.error('[Step2] Supabase save failed:', err);
      setErrorMessage(t.step2.errSave);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSaving(false);
    }
  };

  // Quick preset helper
  const handlePresetHealthy = () => {
    const newAns: Record<number, string> = {};
    currentStage.questions.forEach((q) => {
      if (demographics.ageGroup === 'infant') {
        if (q.id === 6) newAns[q.id] = '아니오';
        else newAns[q.id] = '예';
      } else if (demographics.ageGroup === 'adolescent') {
        if (q.id === 11 || q.id === 12 || q.id === 13) newAns[q.id] = '예';
        else newAns[q.id] = '아니오';
      } else {
        if (q.options) {
          newAns[q.id] = q.options[0];
        } else if (q.id === 17 || q.id === 23) {
          newAns[q.id] = '항상 그렇다';
        } else {
          newAns[q.id] = '그렇지 않다';
        }
      }
    });
    if (onSetAllAnswers) onSetAllAnswers(newAns);
    setErrorMessage('');
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-in relative z-10">
      {/* Header Clinical Card in Clean White Theme */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-5 text-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                  {t.step2.respondent} {currentStage.respondent}
                </span>
                <span className="text-xs text-slate-500 font-medium">{t.step2.target} {currentStage.targetAge}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">{currentStage.title}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePresetHealthy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{t.buttons.fillHealthy}</span>
          </button>
        </div>

        {/* Citation Notice */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-purple-600 shrink-0" />
            <p>
              <strong className="text-slate-900">{t.step2.sourceLabel} </strong>
              {currentStage.citation}
            </p>
          </div>
          {currentStage.citationUrl && (
            <a
              href={currentStage.citationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-purple-600 hover:text-purple-800 font-bold shrink-0"
            >
              <span>{t.step2.paperLink}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
            <span>{t.step2.progressTitle}</span>
            <span className={`font-black ${unansweredQuestions.length === 0 ? 'text-purple-700' : 'text-amber-600'}`}>
              {fmt(t.step2.progressCount, { answered: answeredCount, total: totalQuestions, percent: progressPercent })}
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
            <div
              className="h-full bg-linear-to-r from-purple-700 to-indigo-500 rounded-full transition-all duration-300 shadow-sm"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Error alert if validation fails */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-2xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <p className="text-sm font-black">{errorMessage}</p>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-6">
        {Object.entries(groupedQuestions).map(([domain, qList]) => (
          <div
            key={domain}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl space-y-4 text-slate-800"
          >
            {demographics.ageGroup === 'adult' && (
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                <h3 className="text-sm font-black text-slate-900">{domain}</h3>
              </div>
            )}

            <div className="space-y-4">
              {qList.map((q) => {
                // Dependency check
                if (q.dependsOn) {
                  const parentVal = answers[q.dependsOn.questionId];
                  if (parentVal !== q.dependsOn.expectedAnswer) {
                    return null;
                  }
                }

                const currentVal = answers[q.id];
                const isAnswered = !!currentVal;

                // Options definition
                let optionsToRender: string[];
                if (q.options) {
                  optionsToRender = q.options;
                } else if (demographics.ageGroup === 'infant') {
                  optionsToRender = ['예', '아니오', '불확실함'];
                } else if (demographics.ageGroup === 'adolescent') {
                  if (q.id === 11 || q.id === 12 || q.id === 13) {
                    optionsToRender = ['예', '가끔 그렇다', '아니오'];
                  } else {
                    optionsToRender = ['아니오', '가끔 그렇다', '예'];
                  }
                } else {
                  // Adult default
                  optionsToRender = ['그렇지 않다', '가끔 그렇다', '항상 그렇다'];
                }

                return (
                  <div
                    key={q.id}
                    className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                      isAnswered
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-amber-50/50 border-amber-200 ring-1 ring-amber-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                            isAnswered
                              ? 'bg-purple-600 text-white'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}>
                            {q.id}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
                            {q.text}
                          </span>
                        </div>
                        {q.note && (
                          <p className="text-[11px] text-slate-500 font-medium pl-7">
                            {q.note}
                          </p>
                        )}
                      </div>

                      {isAnswered ? (
                        <span className="text-[10px] font-black text-purple-800 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-full shrink-0">
                          {t.step2.answered}
                        </span>
                      ) : (
                        <span className="text-[10px] font-black text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                          {t.step2.needCheck}
                        </span>
                      )}
                    </div>

                    {/* Options buttons */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1 pl-7">
                      {optionsToRender.map((opt) => {
                        const isChosen = currentVal === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              onAnswerChange(q.id, opt);
                              setErrorMessage('');
                            }}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                              isChosen
                                ? 'bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-600/30 font-black'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                            }`}
                          >
                            {label(opt)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Buttons (Purple) */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-2xl border border-slate-200 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.step2.editInfo}</span>
        </button>

        <button
          type="button"
          disabled={isSaving}
          onClick={handleNextWithValidation}
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-linear-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-xl shadow-purple-950/40 border border-purple-400/30 transition active:scale-[0.99] cursor-pointer ml-auto disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.common.saving}</span>
            </>
          ) : (
            <>
              <span>{t.step2.nextSound}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};