import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { cognitionClockLimitSeconds, cognitionProtocol, cognitionVisualDelaySeconds, cognitionVisualExposureSeconds, type ClockStroke, type CognitionResult, type CognitionSession, type CognitionStep, type CognitionSymbol } from '@/features/cognition/constants/cognition';
import { createCognitionSession, scorePatterns, scoreVisualMemory, scoreWordRecall } from '@/features/cognition/services/cognitionService';
export function useCognitionState() {
  const { user, localDataVersion } = useAuth(); const userId = user?.id ?? null;
  const [owner, setOwner] = useState<string | null>(userId);
  const [step, setStep] = useState<CognitionStep>('intro'); const stepRef = useRef<CognitionStep>('intro');
  const [session, setSession] = useState<CognitionSession | null>(null); const [result, setResult] = useState<CognitionResult | null>(null);
  const [strokes, setStrokes] = useState<ClockStroke[]>([]); const [clockHands, setClockHands] = useState(false);
  const [clockStart, setClockStart] = useState(0); const [clockTimedOut, setClockTimedOut] = useState(false); const [clockSeconds, setClockSeconds] = useState(0); const [clockSubmitted, setClockSubmitted] = useState(false);
  const [recallAnswers, setRecallAnswers] = useState(['', '', '']);
  const [patternIndex, setPatternIndex] = useState(0); const [patternAnswers, setPatternAnswers] = useState<(CognitionSymbol | null)[]>([null, null, null, null]);
  const [visualAnswers, setVisualAnswers] = useState<CognitionSymbol[]>([]); const [visualStart, setVisualStart] = useState(0);
  const [interruptions, setInterruptions] = useState(0); const [now, setNow] = useState(Date.now());
  const patternLock = useRef(false); const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const go = useCallback((value: CognitionStep) => { stepRef.current = value; setStep(value); setNow(Date.now()); }, []);
  const reset = useCallback(() => {
    go('intro'); setSession(null); setResult(null); setStrokes([]); setClockHands(false); setClockStart(0); setClockTimedOut(false); setClockSeconds(0); setClockSubmitted(false);
    setRecallAnswers(['', '', '']); setPatternIndex(0); setPatternAnswers([null, null, null, null]); setVisualAnswers([]); setVisualStart(0); setInterruptions(0); patternLock.current = false;
  }, [go]);
  const checkpoint = { step, session, result, strokes, clockHands, clockStart, clockTimedOut, clockSeconds, clockSubmitted, recallAnswers, patternIndex, patternAnswers, visualAnswers, visualStart, interruptions };
  const checkpointRef = useRef(checkpoint); checkpointRef.current = checkpoint;
  const guestCheckpoint = useRef<typeof checkpoint | null>(null);
  const previousOwner = useRef(userId); const cleanupVersion = useRef(localDataVersion);
  useEffect(() => {
    const cleanup = cleanupVersion.current !== localDataVersion; cleanupVersion.current = localDataVersion;
    if (cleanup) guestCheckpoint.current = null;
    else if (previousOwner.current === null && userId !== null) guestCheckpoint.current = checkpointRef.current;
    reset();
    if (!cleanup && userId === null && guestCheckpoint.current) {
      const saved = guestCheckpoint.current;
      setSession(saved.session); setResult(saved.result); setStrokes(saved.strokes); setClockHands(saved.clockHands);
      setClockStart(saved.clockStart); setClockTimedOut(saved.clockTimedOut); setClockSeconds(saved.clockSeconds); setClockSubmitted(saved.clockSubmitted);
      setRecallAnswers(saved.recallAnswers); setPatternIndex(saved.patternIndex); setPatternAnswers(saved.patternAnswers); setVisualAnswers(saved.visualAnswers); setVisualStart(saved.visualStart);
      setInterruptions(saved.interruptions + (saved.step !== 'intro' && saved.step !== 'result' ? 1 : 0)); go(saved.step);
    }
    previousOwner.current = userId; setOwner(userId);
  }, [userId, localDataVersion, reset, go]);
  const start = useCallback(() => { reset(); setSession(createCognitionSession()); go('words'); }, [reset, go]);
  const beginClock = useCallback(() => { if (stepRef.current !== 'words') return; setClockStart(Date.now()); go('clock'); }, [go]);
  const finishClock = useCallback((timedOut = false, skipped = false) => {
    if (stepRef.current !== 'clock') return;
    setClockSubmitted(!timedOut && !skipped && clockHands && strokes.length > 0); setClockTimedOut(timedOut);
    setClockSeconds(Math.min(cognitionClockLimitSeconds, Math.max(0, Math.round((Date.now() - clockStart) / 1000)))); go('recall');
  }, [clockStart, clockHands, strokes.length, go]);
  const skipClock = useCallback(() => finishClock(false, true), [finishClock]);
  const finishClockRef = useRef(finishClock); finishClockRef.current = finishClock;
  useEffect(() => {
    if (step === 'intro' || step === 'result') return;
    const timer = setInterval(() => {
      if (!alive.current) return;
      const time = Date.now(); setNow(time);
      if (stepRef.current === 'clock' && clockStart && time - clockStart >= cognitionClockLimitSeconds * 1000) finishClockRef.current(true);
      if (stepRef.current === 'visualLearn' && visualStart && time - visualStart >= cognitionVisualExposureSeconds * 1000) go('patterns');
    }, 500);
    return () => clearInterval(timer);
  }, [step, clockStart, visualStart, go]);
  useEffect(() => { const sub = AppState.addEventListener('change', status => {
    if (status === 'background' && !['intro', 'result'].includes(stepRef.current)) setInterruptions(count => count + 1);
    if (status === 'active') setNow(Date.now());
  }); return () => sub.remove(); }, []);
  const appendStroke = useCallback((stroke: ClockStroke) => {
    if (stepRef.current !== 'clock' || !stroke.length) return;
    setStrokes(previous => previous.length >= 200 || previous.reduce((count, item) => count + item.length, 0) + stroke.length > 6000 ? previous : [...previous, stroke]);
  }, []);
  const undoStroke = useCallback(() => { if (stepRef.current === 'clock') setStrokes(previous => previous.slice(0, -1)); }, []);
  const clearClock = useCallback(() => { if (stepRef.current === 'clock') setStrokes([]); }, []);
  const beginHands = useCallback(() => setClockHands(true), []);
  const changeRecall = useCallback((index: number, value: string) => setRecallAnswers(previous => previous.map((answer, position) => position === index ? value.slice(0, 40) : answer)), []);
  const submitRecall = useCallback(() => { if (stepRef.current !== 'recall') return; setVisualStart(Date.now()); go('visualLearn'); }, [go]);
  const selectPattern = useCallback((value: CognitionSymbol) => { patternLock.current = false; setPatternAnswers(previous => previous.map((answer, index) => index === patternIndex ? value : answer)); }, [patternIndex]);
  const nextPattern = useCallback(() => {
    if (stepRef.current !== 'patterns' || !patternAnswers[patternIndex] || patternLock.current) return;
    patternLock.current = true; if (patternIndex < 3) setPatternIndex(index => index + 1); else go('visualRecall');
  }, [patternAnswers, patternIndex, go]);
  const toggleVisual = useCallback((value: CognitionSymbol) => setVisualAnswers(previous => previous.includes(value) ? previous.filter(item => item !== value) : previous.length < 3 ? [...previous, value] : previous), []);
  const visualReadyAt = visualStart + (cognitionVisualExposureSeconds + cognitionVisualDelaySeconds) * 1000;
  const finish = useCallback(() => {
    if (!session || stepRef.current !== 'visualRecall' || visualAnswers.length !== 3 || Date.now() < visualReadyAt) return;
    const recallCorrect = scoreWordRecall(session.words, recallAnswers);
    setResult({ key: session.key, startedAt: session.startedAt, completedAt: new Date().toISOString(), protocol: cognitionProtocol,
      words: session.words, recallAnswers, recallCorrect, recallCount: recallCorrect.filter(Boolean).length,
      patternQuestions: session.patterns, patternAnswers, patternCorrect: scorePatterns(session.patterns, patternAnswers),
      visualTargets: session.visualTargets, visualAnswers, visualCorrect: scoreVisualMemory(session.visualTargets, visualAnswers),
      clockStrokes: strokes, clockCompleted: clockSubmitted, clockTimedOut, clockSeconds, interruptions }); go('result');
  }, [session, recallAnswers, patternAnswers, visualAnswers, visualReadyAt, strokes, clockSubmitted, clockTimedOut, clockSeconds, interruptions, go]);
  const showResult = useCallback(() => { if (result) go('result'); }, [result, go]);
  const visible = owner === userId;
  return { step: visible ? step : 'intro' as CognitionStep, session: visible ? session : null, result: visible ? result : null, strokes: visible ? strokes : [], clockHands, clockTimedOut, recallAnswers: visible ? recallAnswers : ['', '', ''], patternIndex, patternAnswers, visualAnswers, interruptions,
    clockRemaining: Math.max(0, cognitionClockLimitSeconds - Math.floor((now - clockStart) / 1000)),
    visualExposureRemaining: Math.max(0, cognitionVisualExposureSeconds - Math.floor((now - visualStart) / 1000)),
    visualDelayRemaining: Math.max(0, Math.ceil((visualReadyAt - now) / 1000)),
    reset, start, beginClock, finishClock, skipClock, appendStroke, undoStroke, clearClock, beginHands, changeRecall, submitRecall, selectPattern, nextPattern, toggleVisual, finish, showResult };
}
