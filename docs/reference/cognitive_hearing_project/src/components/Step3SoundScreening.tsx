import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  ArrowRight, 
  ArrowLeft, 
  Headphones, 
  Info,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Frequency, EarSide, SoundScreeningResult, Language } from '../types';
import { playPureTone, stopPureTone, ensureAudioContext, preloadAudioFiles } from '../utils/audio';
import { getT, fmt } from '../utils/localize';
import { saveStep3Responses } from '../lib/supabase';

interface Step3Props {
  results: SoundScreeningResult[];
  onSaveResults: (results: SoundScreeningResult[]) => void;
  onNext: (participantId?: string) => void;
  onPrev: () => void;
  language?: Language;
  participantId?: string;
  onSaveSupabase?: (participantId: string, results: SoundScreeningResult[]) => Promise<void>;
}

// Frequencies: 500, 1000, 2000, 3000, 4000, 5000, 8000 in sequence (NO Hz / 헤르츠)
export const FREQUENCY_ITEMS: {
  freq: Frequency;
  label: string;
}[] = [
  { freq: 500, label: '500' },
  { freq: 1000, label: '1,000' },
  { freq: 2000, label: '2,000' },
  { freq: 3000, label: '3,000' },
  { freq: 4000, label: '4,000' },
  { freq: 5000, label: '5,000' },
  { freq: 8000, label: '8,000' },
];

// Volume levels in order: 40 -> 50 -> 60 -> 70 (NO dB / 데시벨)
export const VOLUME_LEVELS = [40, 50, 60, 70] as const;

export const Step3SoundScreening: React.FC<Step3Props> = ({
  results,
  onSaveResults,
  onNext,
  onPrev,
  language = 'en',
  participantId,
  onSaveSupabase = saveStep3Responses,
}) => {
  const isKo = language === 'ko';
  const t = getT(language);

  const [currentToneIndex, setCurrentToneIndex] = useState(0);
  const [currentEar, setCurrentEar] = useState<EarSide>('right');
  const [selectedVolumeIndex, setSelectedVolumeIndex] = useState<number>(0); // 40 first!
  const [isPlaying, setIsPlaying] = useState(false);
  const [localResults, setLocalResults] = useState<SoundScreeningResult[]>(results);
  const [soundFeedback, setSoundFeedback] = useState<'idle' | 'playing' | 'heard' | 'missed'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const playbackIdRef = useRef(0);
  const autoPlayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentItem = FREQUENCY_ITEMS[currentToneIndex];
  const currentVolume = VOLUME_LEVELS[selectedVolumeIndex];

  // Global unlock for Web Audio on first user interaction in window & preload ISO audio files
  useEffect(() => {
    preloadAudioFiles();
    const unlock = () => {
      ensureAudioContext().catch(() => {});
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      if (autoPlayTimerRef.current) {
        clearTimeout(autoPlayTimerRef.current);
        autoPlayTimerRef.current = null;
      }
      stopPureTone();
    };
  }, []);

  // Automatic countdown when completion modal opens
  useEffect(() => {
    if (!showCompletionModal) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setShowCompletionModal(false);
          handleNextDirect();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showCompletionModal]);

  const handleNextDirect = () => {
    if (participantId) {
      onSaveSupabase(participantId, localResults).catch((e) => {
        console.warn('save error:', e);
      });
    }
    onNext(participantId);
  };

  // Play pure tone with single-click guarantee and state tracking
  const playTone = async (
    freq = currentItem.freq,
    vol = currentVolume,
    ear = currentEar
  ) => {
    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
    const pid = ++playbackIdRef.current;
    setIsPlaying(true);
    setSoundFeedback('playing');

    try {
      await playPureTone({
        frequency: freq,
        volumeLevel: vol,
        ear,
        durationSeconds: 1.5,
      });
    } catch (err) {
      console.warn('[Step3] Sound playback failed:', err);
    } finally {
      if (playbackIdRef.current === pid) {
        setIsPlaying(false);
        setSoundFeedback((prev) => (prev === 'playing' ? 'idle' : prev));
      }
    }
  };

  const handlePlayCurrentTone = () => {
    playTone(currentItem.freq, currentVolume, currentEar);
  };

  // Automated sound playback: starts automatically when test mounts or advances
  useEffect(() => {
    if (showCompletionModal) return;

    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
    }

    // 400ms delay gives users time to observe the new frequency/volume and ready their listening
    autoPlayTimerRef.current = setTimeout(() => {
      playTone(currentItem.freq, currentVolume, currentEar);
    }, 400);

    return () => {
      if (autoPlayTimerRef.current) {
        clearTimeout(autoPlayTimerRef.current);
        autoPlayTimerRef.current = null;
      }
    };
  }, [currentToneIndex, selectedVolumeIndex, currentEar, showCompletionModal]);

  // Record test entry saving all required fields
  const recordResponse = (heard: boolean) => {
    // Stop any running tone immediately
    stopPureTone();
    if (autoPlayTimerRef.current) {
      clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }

    const isFinalTest =
      currentEar === 'left' &&
      (currentItem.freq === 8000 || currentToneIndex === FREQUENCY_ITEMS.length - 1) &&
      (currentVolume === 70 || selectedVolumeIndex === VOLUME_LEVELS.length - 1);

    const existingIndex = localResults.findIndex(
      (r) => r.frequency === currentItem.freq && r.ear === currentEar && r.volumeLevel === currentVolume
    );

    const newRecord: SoundScreeningResult = {
      frequency: currentItem.freq,
      ear: currentEar,
      volumeLevel: currentVolume,
      heard,
      testedAt: new Date().toISOString(),
      deviceInfo: t.step3.deviceInfo,
      testMethod: t.step3.testMethod,
      environmentNoise: t.step3.environmentNoise,
      isCompleted: true,
      validityStatus: t.step3.validityStatus,
      validityNote: t.step3.validityNote,
    };

    let updated: SoundScreeningResult[];
    if (existingIndex >= 0) {
      updated = [...localResults];
      updated[existingIndex] = newRecord;
    } else {
      updated = [...localResults, newRecord];
    }

    setLocalResults(updated);
    onSaveResults(updated);
    setSoundFeedback(heard ? 'heard' : 'missed');
    setErrorMessage('');

    // Progressive transition: 40 -> 50 -> 60 -> 70 for current frequency, then next frequency!
    setTimeout(() => {
      if (isFinalTest) {
        setSoundFeedback('idle');
        setCountdown(3);
        setShowCompletionModal(true);
        return;
      }

      if (selectedVolumeIndex < VOLUME_LEVELS.length - 1) {
        setSelectedVolumeIndex((prev) => prev + 1);
        setSoundFeedback('idle');
      } else {
        // Move to next frequency at volume 40
        setSelectedVolumeIndex(0);
        if (currentToneIndex < FREQUENCY_ITEMS.length - 1) {
          setCurrentToneIndex((prev) => prev + 1);
          setSoundFeedback('idle');
        } else if (currentEar === 'right') {
          // Switch to Left ear
          setCurrentEar('left');
          setCurrentToneIndex(0);
          setSelectedVolumeIndex(0);
          setSoundFeedback('idle');
        } else {
          setSoundFeedback('idle');
        }
      }
    }, 350);
  };

  const getRecord = (ear: EarSide, freq: Frequency, vol: number) => {
    return localResults.find((r) => r.ear === ear && r.frequency === freq && r.volumeLevel === vol);
  };

  // Each ear has 6 frequencies. We require at least 1 response per frequency on both ears (12 items)
  const isFreqTested = (ear: EarSide, freq: Frequency) => {
    return localResults.some((r) => r.ear === ear && r.frequency === freq);
  };

  const testedFrequenciesCount = 
    FREQUENCY_ITEMS.filter((f) => isFreqTested('right', f.freq)).length +
    FREQUENCY_ITEMS.filter((f) => isFreqTested('left', f.freq)).length;
  
  const totalRequiredTests = FREQUENCY_ITEMS.length * 2; // 12
  const progressPercent = Math.min(100, Math.round((testedFrequenciesCount / totalRequiredTests) * 100));

  // Strict check: if even one frequency is unchecked, cannot proceed!
  const handleNextWithValidation = async () => {
    if (testedFrequenciesCount < totalRequiredTests) {
      setErrorMessage(fmt(t.step3.errorIncomplete, { done: testedFrequenciesCount, total: totalRequiredTests }));
      window.scrollTo({ top: 100, behavior: 'smooth' });
      return;
    }
    if (!participantId) {
      setErrorMessage(t.step3.errorNoParticipant);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrorMessage('');
    setIsSaving(true);
    try {
      await onSaveSupabase(participantId, localResults);
      onNext(participantId);
    } catch (err) {
      console.error('[Step3] Supabase save failed:', err);
      setErrorMessage(t.step3.errorSave);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-in relative">
      {/* Friendly Guide Banner */}
      <div className="bg-purple-50/70 rounded-3xl p-5 sm:p-6 border border-purple-200 text-purple-950 flex items-start gap-3.5">
        <Info className="w-6 h-6 text-purple-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-black">{t.banners.step3Title}</h2>
          <p className="text-xs sm:text-sm text-purple-900 leading-relaxed font-medium">
            {t.banners.step3Sub}{' '}
            {t.step3.guideBefore}
            <strong>‘{t.buttons.soundHeard}’</strong>
            {t.step3.guideBetween}
            <strong>‘{t.buttons.soundMissed}’</strong>
            {t.step3.guideAfter}
          </p>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-2xl flex items-center gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <p className="text-xs sm:text-sm font-black">{errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Testing Station */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6 flex flex-col justify-between">
          <div>
            {/* Header info & Ear Switcher Buttons (Purple) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">{t.banners.step3Title}</h3>
                  <p className="text-xs text-slate-500 font-semibold">{fmt(t.labels.stepNumber, { step: 2, total: 6 })}</p>
                </div>
              </div>

              {/* Ear Switcher Buttons (Purple) */}
              <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentEar('right');
                    setSoundFeedback('idle');
                  }}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    currentEar === 'right' ? 'bg-purple-600 text-white shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.labels.earRight}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentEar('left');
                    setSoundFeedback('idle');
                  }}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    currentEar === 'left' ? 'bg-purple-600 text-white shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.labels.earLeft}
                </button>
              </div>
            </div>

            {/* Test frequency items list - 500, 1000, 2000, 3000, 4000, 5000 (NUMBERS ONLY, NO Hz) */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-600">{t.step3.testItemsOrder}</span>
                <span className="text-[11px] text-purple-700 font-bold">
                  {fmt(t.step3.currentSelection, { value: currentItem.label })}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {FREQUENCY_ITEMS.map((item, idx) => {
                  const isCur = idx === currentToneIndex;
                  const tested = isFreqTested(currentEar, item.freq);
                  return (
                    <button
                      key={item.freq}
                      type="button"
                      onClick={() => {
                        setCurrentToneIndex(idx);
                        setSoundFeedback('idle');
                      }}
                      className={`py-2 px-1 rounded-xl text-center transition cursor-pointer border ${
                        isCur
                          ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                          : tested
                          ? 'bg-purple-50 text-purple-900 border-purple-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <div className="text-xs sm:text-sm font-black">{item.label}</div>
                      <div className="text-[10px] mt-0.5 font-bold opacity-80">
                        {tested ? t.step3.completed : '-'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Test Volume Level - 40, 50, 60, 70 in sequence (NUMBERS ONLY, NO dB) */}
            <div className="pt-4 pb-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-600">
                  {t.labels.soundVolumeStep} {t.step3.volumeOrder}
                </span>
                <span className="text-[11px] text-purple-700 font-bold">
                  {t.labels.soundPerceptionResponse}: <span className="font-mono text-purple-900 font-black">{currentVolume}</span>
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {VOLUME_LEVELS.map((vol, vIdx) => (
                  <button
                    key={vol}
                    type="button"
                    onClick={() => {
                      setSelectedVolumeIndex(vIdx);
                      setSoundFeedback('idle');
                    }}
                    className={`py-2 px-2 rounded-xl text-center font-black text-xs sm:text-sm border transition cursor-pointer ${
                      currentVolume === vol
                        ? 'bg-purple-600 text-white border-purple-700 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-purple-50 hover:text-purple-700'
                    }`}
                  >
                    {vol}
                  </button>
                ))}
              </div>
            </div>

            {/* Acoustic Visualizer Orb (Purple) */}
            <div className="my-5 flex flex-col items-center justify-center">
              <div className="relative w-36 h-36 flex items-center justify-center">
                {isPlaying && (
                  <>
                    <span className="absolute inset-0 rounded-full bg-purple-400/20 animate-ping duration-1000 pointer-events-none" />
                    <span className="absolute inset-4 rounded-full bg-purple-400/30 animate-pulse duration-700 pointer-events-none" />
                  </>
                )}

                <button
                  type="button"
                  onClick={handlePlayCurrentTone}
                  aria-label="Play sound"
                  className={`w-32 h-32 rounded-full flex flex-col items-center justify-center transition-all shadow-xl cursor-pointer select-none active:scale-95 ${
                    isPlaying
                      ? 'bg-purple-600 text-white scale-105 shadow-purple-500/40 ring-4 ring-purple-300'
                      : soundFeedback === 'heard'
                      ? 'bg-purple-700 text-white shadow-purple-500/30'
                      : soundFeedback === 'missed'
                      ? 'bg-slate-500 text-white'
                      : 'bg-linear-to-tr from-purple-600 to-indigo-600 text-white hover:scale-103 shadow-lg shadow-purple-600/30'
                  }`}
                >
                  <Volume2 className={`w-8 h-8 mb-1 ${isPlaying ? 'animate-bounce' : ''}`} />
                  <span className="text-xs font-black">
                    {isPlaying ? t.step3.playing : t.buttons.listenSound}
                  </span>
                </button>
              </div>

              {/* Status */}
              <div className="text-center mt-3 space-y-1">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.step3.currentTestItem}</span>
                <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-center justify-center gap-2">
                  <span className="text-slate-900 font-black tracking-tight">{currentItem.label}</span>
                  <span className="text-slate-300 font-bold">•</span>
                  <span className="text-purple-600 font-mono font-black">{currentVolume}</span>
                </div>
              </div>
            </div>

            {/* User Response Buttons (Purple Primary) */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => recordResponse(true)}
                className="py-3.5 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-black shadow-md shadow-purple-600/25 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{t.buttons.soundHeard}</span>
              </button>
              <button
                type="button"
                onClick={() => recordResponse(false)}
                className="py-3.5 px-4 rounded-2xl bg-purple-100 hover:bg-purple-200 text-purple-900 border border-purple-200 text-xs sm:text-sm font-black transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{t.buttons.soundMissed}</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <p className="max-w-sm text-[11px] font-medium leading-relaxed text-slate-500">
              {t.step3.soundScreeningDisclaimer}
            </p>
            <span className="text-xs font-bold text-slate-400">
              {fmt(t.step3.completedCount, { done: testedFrequenciesCount, total: totalRequiredTests })}
            </span>
          </div>
        </div>

        {/* Right Panel: Matrix of Results */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-sm font-black text-slate-900">{t.step3.tableTitle}</h4>
              <span className={`text-xs font-black ${testedFrequenciesCount === totalRequiredTests ? 'text-purple-700' : 'text-amber-600'}`}>
                {fmt(t.step3.percentComplete, { percent: progressPercent })}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-purple-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Right Ear Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-purple-800">{t.labels.earRight}</span>
                <span className="text-[11px] text-slate-400 font-bold">
                  {FREQUENCY_ITEMS.filter((item) => isFreqTested('right', item.freq)).length} / 7
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {FREQUENCY_ITEMS.map((item) => {
                  const tested = isFreqTested('right', item.freq);
                  return (
                    <div
                      key={`r-${item.freq}`}
                      className={`p-2 rounded-xl border text-[11px] font-bold ${
                        tested
                          ? 'bg-purple-600 text-white border-purple-700'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      <div className="font-black">{item.label}</div>
                      <div className="text-[9px] mt-0.5">{tested ? t.step3.recognized : '-'}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Left Ear Table */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-indigo-800">{t.labels.earLeft}</span>
                <span className="text-[11px] text-slate-400 font-bold">
                  {FREQUENCY_ITEMS.filter((item) => isFreqTested('left', item.freq)).length} / 7
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {FREQUENCY_ITEMS.map((item) => {
                  const tested = isFreqTested('left', item.freq);
                  return (
                    <div
                      key={`l-${item.freq}`}
                      className={`p-2 rounded-xl border text-[11px] font-bold ${
                        tested
                          ? 'bg-purple-600 text-white border-purple-700'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      <div className="font-black">{item.label}</div>
                      <div className="text-[9px] mt-0.5">{tested ? t.step3.recognized : '-'}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 6.2 Clinical Protocol Notice */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1 text-[11px] text-slate-500 leading-relaxed font-medium">
              <p className="font-bold text-slate-700">{t.step3.protocolTitle}</p>
              <p>{t.step3.protocolLine1}</p>
              <p>{t.step3.protocolLine2}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Buttons (Purple) */}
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
          disabled={isSaving}
          onClick={handleNextWithValidation}
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-purple-600/25 transition active:scale-[0.99] cursor-pointer ml-auto opacity-70 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.common.saving}</span>
            </>
          ) : (
            <>
              <span>{t.buttons.next} (3/6)</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Completion Modal: Sound Recognition and Response Screening Test has been completed */}
      {showCompletionModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in rounded-3xl min-h-125">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-purple-200 text-center space-y-5 animate-scale-up">
            <div className="w-16 h-16 rounded-3xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto shadow-md">
              <CheckCircle2 className="w-9 h-9 text-purple-600" />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-black px-3 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                {t.step3.screeningCompleteTitle}
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {t.step3.screeningCompleteDesc}
              </h3>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                  {t.labels.earRight}
                </span>
                <span className="text-purple-700 font-black">{t.step3.freqsCompleted}</span>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                  {t.labels.earLeft}
                </span>
                <span className="text-indigo-700 font-black">{t.step3.freqsCompleted}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowCompletionModal(false);
                  handleNextDirect();
                }}
                className="w-full py-3.5 bg-linear-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-black text-sm rounded-2xl shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>{t.step3.proceedToCognitive}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <p className="text-[11px] text-slate-400 font-semibold">
                {countdown > 0 
                  ? fmt(t.step3.advancingCountdown, { countdown })
                  : t.step3.advancing}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
