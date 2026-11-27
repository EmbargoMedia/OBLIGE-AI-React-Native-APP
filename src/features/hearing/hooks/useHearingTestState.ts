import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import { useHearingUsageState } from '@/features/hearing/hooks/useHearingUsageState';
import { useWellbeingPlayer } from '@/features/sound/hooks/useWellbeingPlayer';
import { createHearingProfile, createHearingDevices, getHearingQuestions, getToneCursor, validateHearingProfile, hasHearingAnswer, getHearingQuestionOptions } from '@/features/hearing/services/hearingTestService';
import { playHearingTone, stopHearingTone } from '@/features/hearing/services/hearingToneService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { infantReactionLabels, type InfantSoundReaction, type InfantSoundResponse, type HearingStage, type HearingProfile, type HearingConsents, type HearingDevices, type ToneResponse, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { getInfantSoundCursor, getInfantSoundRows } from '@/features/hearing/services/hearingInfantSoundService';

export function useHearingTestState() {
  const { user, localDataVersion } = useAuth();
  const [resultOwner, setResultOwner] = useState<string | null>(user?.id ?? null);
  const player = useWellbeingPlayer();
  const membership = useMembershipAccess();
  const usage = useHearingUsageState(membership.connected, membership.loading, user?.id ?? null);
  const [stage, setStage] = useState<HearingStage>('consent');
  const [consents, setConsents] = useState<HearingConsents>({ purpose: false, minimum: false, research: false });
  const [profile, setProfile] = useState<HearingProfile>(() => createHearingProfile(user?.email));
  const [devices, setDevices] = useState<HearingDevices>(createHearingDevices);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [tones, setTones] = useState<ToneResponse[]>([]);
  const [infantSounds, setInfantSounds] = useState<InfantSoundResponse[]>([]);
  const [result, setResult] = useState<HearingResult | null>(null);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState(false);
  const [listened, setListened] = useState(false);
  const [soundStarted, setSoundStarted] = useState(false);
  const [headphones, setHeadphones] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [volumeReady, setVolumeReady] = useState(false);
  const playGeneration = useRef(0);
  const playingRef = useRef(false);
  const listenedRef = useRef(false);
  const questions = useMemo(() => getHearingQuestions(profile.participant), [profile.participant]);
  const cursor = useMemo(() => getToneCursor(tones), [tones]);
  const infantSoundRows = useMemo(() => getInfantSoundRows(infantSounds), [infantSounds]);
  const infantCursor = useMemo(() => getInfantSoundCursor(infantSounds), [infantSounds]);
  const currentQuestionAnswered = Boolean(questions[questionIndex] && hasHearingAnswer(profile.participant, questions[questionIndex], answers));
  const surveyComplete = questions.length > 0 && questions.every(question => hasHearingAnswer(profile.participant, question, answers));

  const stop = useCallback(() => {
    ++playGeneration.current;
    playingRef.current = false; listenedRef.current = false;
    setPlaying(false); setListened(false);
    void stopHearingTone();
  }, []);
  const reset = useCallback(() => {
    stop(); usage.release();
    setStage('consent'); setConsents({ purpose: false, minimum: false, research: false });
    setProfile(createHearingProfile(user?.email)); setDevices(createHearingDevices());
    setAnswers({}); setQuestionIndex(0); setTones([]); setInfantSounds([]); setResult(null); setError('');
    setHeadphones(false); setQuiet(false); setVolumeReady(false); setSoundStarted(false);
  }, [stop, user?.email, usage.release]);
  const resetRef = useRef(reset);
  resetRef.current = reset;
  const checkpoint = { stage, consents, profile, devices, answers, questionIndex, tones, infantSounds, result };
  const checkpointRef = useRef(checkpoint); checkpointRef.current = checkpoint;
  const guestCheckpoint = useRef<typeof checkpoint | null>(null);
  const previousOwner = useRef(user?.id ?? null);
  const cleanupVersion = useRef(localDataVersion);
  // A visitor draft stays separate: never silently assign it to a member account.
  // Restoring a visitor checkpoint never restarts audio or uploads health records.
  useEffect(() => {
    const nextOwner = user?.id ?? null;
    const cleanup = cleanupVersion.current !== localDataVersion;
    cleanupVersion.current = localDataVersion;
    if (cleanup) guestCheckpoint.current = null;
    else if (previousOwner.current === null && nextOwner !== null) guestCheckpoint.current = checkpointRef.current;
    resetRef.current();
    if (!cleanup && nextOwner === null && guestCheckpoint.current) {
      const saved = guestCheckpoint.current;
      setStage(saved.stage); setConsents(saved.consents); setProfile(saved.profile); setDevices(saved.devices);
      setAnswers(saved.answers); setQuestionIndex(saved.questionIndex); setTones(saved.tones); setInfantSounds(saved.infantSounds); setResult(saved.result);
    }
    previousOwner.current = nextOwner; setResultOwner(nextOwner);
  }, [user?.id, localDataVersion]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state !== 'active') stop(); });
    return () => { subscription.remove(); ++playGeneration.current; void stopHearingTone(); };
  }, [stop]);
  useEffect(() => {
    if ((player.isPlaying || player.isLoading || player.isBuffering) && playingRef.current) {
      stop();
      setError('무드에딧 음악이 재생되어 소리 테스트를 중지했습니다. 일시정지 후 다시 재생해 주세요.');
    }
  }, [player.isPlaying, player.isLoading, player.isBuffering, stop]);

  const changeProfile = useCallback(<K extends keyof HearingProfile>(key: K, value: HearingProfile[K]) => {
    setProfile(previous => ({ ...previous, [key]: value })); setError(''); setResult(null);
    if (['participant', 'year', 'month', 'day'].includes(key)) {
      stop(); setAnswers({}); setQuestionIndex(0); setTones([]); setInfantSounds([]); setSoundStarted(false);
      setHeadphones(false); setQuiet(false); setVolumeReady(false);
    }
  }, [stop]);
  const toggleConsent = useCallback((key: keyof HearingConsents) => {
    setConsents(previous => ({ ...previous, [key]: !previous[key] })); setError('');
  }, []);
  const changeDevice = useCallback((key: Exclude<keyof HearingDevices, 'factors'>, value: string) => {
    setDevices(previous => ({ ...previous, [key]: value })); setError('');
  }, []);
  const toggleFactor = useCallback((value: string) => setDevices(previous => {
    const none = '아직 고려해 본 적이 없습니다.';
    const factors = previous.factors.includes(value) ? previous.factors.filter(item => item !== value)
      : value === none ? [none] : [...previous.factors.filter(item => item !== none), value];
    return { ...previous, factors, other: factors.includes('기타') ? previous.other : '' };
  }), []);
  const answerQuestion = useCallback((value: string) => {
    if (stage !== 'survey' || !usage.admitted) return;
    const question = questions[questionIndex];
    if (!question || !getHearingQuestionOptions(profile.participant, question).includes(value)) return;
    const nextAnswers = { ...answers, [question.id]: value };
    setAnswers(nextAnswers); setError('');
    // Transition on the last actual response; never autoplay audio or auto-fill answers.
    if (questionIndex === questions.length - 1) {
      const missingIndex = questions.findIndex(item => !hasHearingAnswer(profile.participant, item, nextAnswers));
      if (missingIndex >= 0) { setQuestionIndex(missingIndex); setError('아직 응답하지 않은 문항을 먼저 완료해 주세요.'); return; }
      setSoundStarted(false); setStage('sound');
    }
  }, [questions, questionIndex, profile.participant, answers, stage, usage.admitted]);

  const complete = useCallback((finalTones: ToneResponse[], finalInfantSounds: InfantSoundResponse[] = infantSounds) => {
    if (!surveyComplete) {
      setError('모든 문진 문항에 실제 응답을 선택해야 결과를 볼 수 있습니다.');
      setStage('survey'); return;
    }
    if (profile.participant === 'infant' && getInfantSoundCursor(finalInfantSounds) !== null) {
      setError('7개 소리 항목의 보호자 관찰을 모두 기록해야 통합 결과를 볼 수 있습니다.'); return;
    }
    if (profile.participant !== 'infant' && getToneCursor(finalTones)) {
      setError('양쪽 귀의 소리 반응을 모두 기록해야 합니다.'); return;
    }
    stop();
    setResult({ completedAt: new Date().toISOString(), profile: { ...profile }, consents: { ...consents },
      devices: { ...devices, factors: [...devices.factors] }, answers: { ...answers }, tones: [...finalTones], infantSounds: profile.participant === 'infant' ? finalInfantSounds.map(item => ({ ...item })) : [] });
    setStage('result'); setError('');
  }, [profile, consents, devices, answers, stop, surveyComplete, infantSounds]);

  const next = useCallback(async () => {
    if (usage.busy || usage.loading) return;
    setError('');
    if (stage === 'consent') {
      if (!consents.purpose || !consents.minimum) { setError('필수 동의 2개를 확인해야 다음 단계로 진행할 수 있습니다.'); return; }
      if (!await usage.begin()) return;
      setStage('profile'); return;
    }
    if (!usage.admitted) { setStage('consent'); return; }
    if (stage === 'profile') {
      const message = validateHearingProfile(profile);
      if (message) { setError(message); return; }
      setStage('devices'); return;
    }
    if (stage === 'devices') {
      if (!devices.usage || !devices.intention) {
        setError('현재 기기 사용 여부와 향후 구매 의향을 선택해 주세요. 나머지 구매 정보는 선택 항목입니다.'); return;
      }
      setStage('survey'); return;
    }
    if (stage !== 'survey') return;
    const question = questions[questionIndex];
    if (!question || !hasHearingAnswer(profile.participant, question, answers)) {
      setError('실제 경험에 맞는 응답을 선택해 주세요.'); return;
    }
    if (questionIndex < questions.length - 1) { setQuestionIndex(index => index + 1); return; }
    const missingIndex = questions.findIndex(item => !hasHearingAnswer(profile.participant, item, answers));
    if (missingIndex >= 0) {
      setQuestionIndex(missingIndex); setError('아직 응답하지 않은 문항을 먼저 완료해 주세요.'); return;
    }
    setSoundStarted(false); setStage('sound');
  }, [stage, consents, profile, devices, questions, questionIndex, answers, complete, usage.busy, usage.loading, usage.begin, usage.admitted]);

  const back = useCallback(() => {
    stop(); setError('');
    if (stage === 'profile') setStage('consent');
    else if (stage === 'devices') setStage('profile');
    else if (stage === 'survey' && questionIndex > 0) setQuestionIndex(index => index - 1);
    else if (stage === 'survey') setStage('devices');
    else if (stage === 'sound') {
      setSoundStarted(false); setQuestionIndex(Math.max(0, questions.length - 1)); setStage('survey');
    }
  }, [stage, questionIndex, questions.length, stop]);
  const startSound = useCallback(() => {
    if (stage !== 'sound' || !usage.admitted || !surveyComplete) return;
    if (!headphones || !quiet || !volumeReady) {
      setError(profile.participant === 'infant'
        ? '스피커 관찰·조용한 공간·낮은 고정 음량을 모두 확인해 주세요.'
        : '헤드폰·조용한 환경·낮은 고정 음량을 모두 확인해 주세요.');
      return;
    }
    setError(''); setSoundStarted(true);
  }, [stage, usage.admitted, profile.participant, surveyComplete, headphones, quiet, volumeReady]);
  const reviewSoundSetup = useCallback(() => { stop(); setError(''); setSoundStarted(false); }, [stop]);
  const changeSetup = useCallback((key: 'headphones' | 'quiet' | 'volumeReady', value: boolean) => {
    stop();
    if (key === 'headphones') setHeadphones(value);
    else if (key === 'quiet') setQuiet(value);
    else setVolumeReady(value);
    if (!value) setSoundStarted(false);
    setError('');
  }, [stop]);

  const play = useCallback(async () => {
    if (!usage.admitted || !soundStarted || playingRef.current || (profile.participant === 'infant' ? infantCursor === null : !cursor) || stage !== 'sound' || !surveyComplete) return;
    if (!headphones || !quiet || !volumeReady) {
      setError(profile.participant === 'infant'
        ? '스피커 관찰·조용한 공간·낮은 음량 설정을 모두 확인해 주세요.'
        : '스테레오 헤드폰·조용한 환경·낮은 음량 설정을 모두 확인해 주세요.');
      return;
    }
    if (player.isPlaying || player.isLoading || player.isBuffering) {
      setError('무드에딧 음악을 먼저 일시정지하고 다른 앱의 소리도 멈춰 주세요.'); return;
    }
    playingRef.current = true; listenedRef.current = false;
    setPlaying(true); setListened(false); setError('');
    const revision = ++playGeneration.current;
    try {
      const played = profile.participant === 'infant'
        ? await playHearingTone(infantCursor!, 40, 'both')
        : await playHearingTone(cursor!.frequency, cursor!.level, cursor!.ear);
      if (revision === playGeneration.current) {
        listenedRef.current = played; setListened(played);
        if (!played) setError('재생이 중단되었습니다. 소리를 다시 재생한 후 응답해 주세요.');
      }
    } catch (reason) {
      if (revision === playGeneration.current) setError(getErrorMessage(reason));
    } finally {
      if (revision === playGeneration.current) { playingRef.current = false; setPlaying(false); }
    }
  }, [cursor, stage, headphones, quiet, volumeReady, player.isPlaying, player.isLoading, player.isBuffering, usage.admitted, soundStarted, surveyComplete, profile.participant, infantCursor]);
  const respond = useCallback((heard: boolean) => {
    if (!usage.admitted || !soundStarted || !cursor || !listenedRef.current || playingRef.current || stage !== 'sound' || !surveyComplete || profile.participant === 'infant') return;
    listenedRef.current = false; setListened(false); setError('');
    const nextTones = [...tones, { ear: cursor.ear, frequency: cursor.frequency, level: cursor.level, heard }];
    setTones(nextTones);
    if (!getToneCursor(nextTones)) complete(nextTones);
  }, [cursor, tones, complete, usage.admitted, soundStarted, stage, surveyComplete, profile.participant]);

  const respondInfant = useCallback((reaction: InfantSoundReaction) => {
    if (profile.participant !== 'infant' || stage !== 'sound' || !usage.admitted || !soundStarted || !surveyComplete || infantCursor === null || !listenedRef.current || playingRef.current || !Object.prototype.hasOwnProperty.call(infantReactionLabels, reaction)) return;
    listenedRef.current = false; setListened(false); setError('');
    const nextResponses = [...infantSounds.filter(item => item.frequency !== infantCursor), { frequency: infantCursor, reaction }];
    setInfantSounds(nextResponses);
    if (getInfantSoundCursor(nextResponses) === null) complete([], nextResponses);
  }, [profile.participant, stage, usage.admitted, soundStarted, surveyComplete, infantCursor, infantSounds, complete]);

  return { usage, stage, consents, profile, devices, answers, questionIndex, questions,
    infantSounds, infantSoundRows, infantCursor, respondInfant,
    currentQuestionAnswered, surveyComplete, cursor, tones, result: resultOwner === (user?.id ?? null) ? result : null, error, playing, listened,
    soundStarted, startSound, reviewSoundSetup, headphones, quiet, volumeReady,
    toggleConsent, changeProfile, changeDevice, toggleFactor, answerQuestion, next, back,
    play, respond, stop, reset, changeSetup };
}
