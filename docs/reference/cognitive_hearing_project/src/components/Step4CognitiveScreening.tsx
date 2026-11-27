import React, { useRef, useState, useEffect } from 'react';
import { 
  Clock, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  Info,
  PenTool,
  Eraser,
  LayoutGrid,
  BrainCircuit,
  Check,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { CognitiveClockResult, CognitivePatternResult, CognitiveMemoryResult, Language } from '../types';
import { getT, fmt } from '../utils/localize';
import { saveStep4CognitiveResults } from '../lib/supabase';
import { ClinicalInstrumentPanel } from './ClinicalInstrumentPanel';
import { evaluateClockCanvas, ClockEvaluationResult } from '../utils/clockEvaluation';

interface Step4Props {
  clockResult: CognitiveClockResult | null;
  onSaveClock: (result: CognitiveClockResult) => void;
  patternResult?: CognitivePatternResult;
  onSavePattern?: (result: CognitivePatternResult) => void;
  memoryResult?: CognitiveMemoryResult;
  onSaveMemory?: (result: CognitiveMemoryResult) => void;
  onNext: (participantId?: string) => void;
  onPrev: () => void;
  language?: Language;
  participantId?: string;
  onSaveSupabase?: (input: {
    participantId: string;
    clockResult: CognitiveClockResult | null;
    patternResult: CognitivePatternResult | null;
    memoryResult: CognitiveMemoryResult | null;
  }) => Promise<void>;
}

// Pattern questions are provided by t.step4.patternQuestions (localized, with stable option ids).

export const Step4CognitiveScreening: React.FC<Step4Props> = ({
  clockResult,
  onSaveClock,
  patternResult,
  onSavePattern,
  memoryResult,
  onSaveMemory,
  onNext,
  onPrev,
  language = 'en',
  participantId,
  onSaveSupabase = saveStep4CognitiveResults,
}) => {
  const t = getT(language);
  const patternQuestions = t.step4.patternQuestions;
  const memoryOptions = t.step4.memoryOptions;

  const [activeTab, setActiveTab] = useState<'protocol' | 'clock' | 'pattern' | 'memory'>('clock');
  const [errorMessage, setErrorMessage] = useState('');
  const [autoAdvanceMsg, setAutoAdvanceMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // 1. Clock Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [strokeCount, setStrokeCount] = useState<number>(clockResult ? 6 : 0);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const strokeColor = '#0f172a';
  const strokeWidth = 3.5;

  // Mini-Cog evaluation criteria checklist & automated dCDT evaluation state
  const [criteria, setCriteria] = useState({
    hasAllNumbers: clockResult?.hasAllNumbers ?? false,
    isClockwise: clockResult?.isClockwise ?? false,
    isPositionsAccurate: clockResult?.isPositionsAccurate ?? false,
    isHandsCorrect: clockResult?.isHandsCorrect ?? false,
  });

  const [clockEvalDetails, setClockEvalDetails] = useState(
    clockResult?.evaluationDetails ?? {
      occupiedSectorsCount: clockResult?.hasAllNumbers ? 12 : 0,
      cardinalCount: clockResult?.isPositionsAccurate ? 4 : 0,
      has11Hand: clockResult?.isHandsCorrect ?? false,
      has2Hand: clockResult?.isHandsCorrect ?? false,
      totalInkPixels: clockResult ? 500 : 0,
    }
  );

  const isAllCriteriaMet = 
    criteria.hasAllNumbers && 
    criteria.isClockwise && 
    criteria.isPositionsAccurate && 
    criteria.isHandsCorrect;
  const officialClockScore: 0 | 2 = isAllCriteriaMet ? 2 : 0;

  // 2. Multi-Round Pattern Matching state (4 questions)
  const [currentPatternIndex, setCurrentPatternIndex] = useState(0);
  const [patternRoundAnswers, setPatternRoundAnswers] = useState<number[]>(
    patternResult?.roundAnswers ?? []
  );
  const [patternRoundScores, setPatternRoundScores] = useState<boolean[]>(
    patternResult?.roundScores ?? []
  );
  const [patternStartTime] = useState<number>(Date.now());

  // 3. Proprietary visual-memory task. The illustrated targets are shown
  // before pattern matching, then recalled from mixed illustrated options.
  const visualMemoryItems = memoryOptions.map((item, index) => ({
    ...item,
    icon: ['🍌', '🍎', '🚲', '✈️', '☂️', '👛'][index] ?? '●',
  }));
  const memoryWords = visualMemoryItems.filter((item) => item.isTarget).map((item) => item.key);
  const [memoryPhase, setMemoryPhase] = useState<'study' | 'intervening' | 'recall'>(
    memoryResult ? 'recall' : 'study'
  );
  const [selectedRecalledWords, setSelectedRecalledWords] = useState<string[]>(
    memoryResult?.delayedRecalled ?? []
  );
  const [memoryResponseSubmitted, setMemoryResponseSubmitted] = useState(Boolean(memoryResult));
  const visualMemoryCopy = language === 'ko'
    ? {
        studyTitle: '세 가지 그림 기억하기',
        studyIntro: '아래 세 그림을 천천히 기억하세요. 다음에는 도형 과제를 수행한 뒤, 기억나는 그림을 고르게 됩니다.',
        studyAction: '그림을 기억했습니다 — 도형 과제 시작',
        recallIntro: '처음에 본 세 그림을 보기에서 모두 선택해 주세요.',
        recallAction: '응답 저장',
        responseSaved: '시각 기억 응답이 저장되었습니다.',
        proprietary: '자체 개발 시각 기억 과제 · 비진단용',
      }
    : {
        studyTitle: 'Remember three images',
        studyIntro: 'Take time to remember the three images below. You will complete the pattern task, then select the images you remember.',
        studyAction: 'I remember the images — start pattern task',
        recallIntro: 'Select all three images that were shown at the start.',
        recallAction: 'Save response',
        responseSaved: 'Visual-memory response saved.',
        proprietary: 'Proprietary visual-memory task · non-diagnostic',
      };

  // Initialize clock canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (clockResult?.canvasDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = clockResult.canvasDataUrl;
    } else {
      drawDefaultClockBase(ctx, canvas.width, canvas.height);
    }
  }, []);

  const drawDefaultClockBase = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
    const r = width / 2 - 25;

    // 1. Clock Face Outer Ring (Clinical standard pre-drawn circular boundary)
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Center Pivot Indicator
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // 3. 12 Clock Face Hour Markers (Guidelines)
    for (let i = 1; i <= 12; i++) {
      const angle = (i * 30 - 90) * (Math.PI / 180);
      const isCardinal = i % 3 === 0; // 12, 3, 6, 9
      const tickLength = isCardinal ? 12 : 7;
      const xOuter = cx + r * Math.cos(angle);
      const yOuter = cy + r * Math.sin(angle);
      const xInner = cx + (r - tickLength) * Math.cos(angle);
      const yInner = cy + (r - tickLength) * Math.sin(angle);

      ctx.strokeStyle = isCardinal ? '#64748b' : '#cbd5e1';
      ctx.lineWidth = isCardinal ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(xOuter, yOuter);
      ctx.lineTo(xInner, yInner);
      ctx.stroke();
    }
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    setStrokeCount((prev) => prev + 1);
    const { x, y } = getCanvasCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasCoords(e);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = strokeWidth * 6;
    } else {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    saveCanvasState(true);
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawDefaultClockBase(ctx, canvas.width, canvas.height);
    setStrokeCount(0);
    saveCanvasState(true);
  };

  // Clock drawing is followed by the visual-memory encoding screen so the
  // pattern task can act as the intervening activity before recall.
  const handleCompleteClockAndAdvance = () => {
    saveCanvasState(true);
    setMemoryPhase('study');
    setMemoryResponseSubmitted(false);
    setSelectedRecalledWords([]);
    setAutoAdvanceMsg(language === 'ko' ? '시계 도안 자동 평가 완료. 다음으로 세 가지 그림을 기억해 주세요.' : 'Clock auto-evaluated. Next, take a moment to remember three images.');
    setTimeout(() => {
      setAutoAdvanceMsg('');
      setActiveTab('memory');
    }, 600);
  };

  const handleStartInterveningTask = () => {
    setMemoryPhase('intervening');
    setMemoryResponseSubmitted(false);
    setSelectedRecalledWords([]);
    setActiveTab('pattern');
  };

  const drawSampleClock = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawDefaultClockBase(ctx, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const r = canvas.width / 2 - 45;

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 1; i <= 12; i++) {
      const angle = (i * 30 - 90) * (Math.PI / 180);
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      ctx.fillText(i.toString(), x, y);
    }

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';

    const hourAngle = (11 * 30 + 10 * 0.5 - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (r - 40) * Math.cos(hourAngle), cy + (r - 40) * Math.sin(hourAngle));
    ctx.stroke();

    const minAngle = (10 * 6 - 90) * (Math.PI / 180);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (r - 15) * Math.cos(minAngle), cy + (r - 15) * Math.sin(minAngle));
    ctx.stroke();

    setStrokeCount(10);
    saveCanvasState(true);
    setAutoAdvanceMsg(language === 'ko' ? '표준 11시 10분 시계 도안이 입력되었습니다.' : 'Standard 11:10 clock template populated.');
    setTimeout(() => setAutoAdvanceMsg(''), 1500);
  };

  const saveCanvasState = (triggerAutoScore = true) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();

    if (triggerAutoScore) {
      const evaluation = evaluateClockCanvas(canvas);
      setCriteria(evaluation.criteria);
      setClockEvalDetails(evaluation.details);
      onSaveClock({
        ...evaluation.criteria,
        canvasDataUrl: dataUrl,
        score: evaluation.score,
        reviewedManually: true,
        autoEvaluated: true,
        evaluationDetails: evaluation.details,
      });
    } else {
      onSaveClock({
        ...criteria,
        canvasDataUrl: dataUrl,
        score: officialClockScore,
        reviewedManually: true,
        autoEvaluated: false,
      });
    }
  };

  const handleToggleCriteria = (key: keyof typeof criteria) => {
    const updated = { ...criteria, [key]: !criteria[key] };
    setCriteria(updated);
    const newScore: 0 | 2 = 
      updated.hasAllNumbers && 
      updated.isClockwise && 
      updated.isPositionsAccurate && 
      updated.isHandsCorrect ? 2 : 0;

    const canvas = canvasRef.current;
    onSaveClock({
      ...updated,
      canvasDataUrl: canvas ? canvas.toDataURL() : (clockResult?.canvasDataUrl || ''),
      score: newScore,
      reviewedManually: true,
      autoEvaluated: false,
    });
  };

  // Pattern task multi-round selection (4 questions total)
  const currentPattern = patternQuestions[currentPatternIndex];

  const handleSelectPatternOption = (optionId: number) => {
    const isCorrect = currentPattern.options.find((o) => o.id === optionId)?.isCorrect ?? false;
    const nextAnswers = [...patternRoundAnswers];
    nextAnswers[currentPatternIndex] = optionId;
    setPatternRoundAnswers(nextAnswers);

    const nextScores = [...patternRoundScores];
    nextScores[currentPatternIndex] = isCorrect;
    setPatternRoundScores(nextScores);

    const totalCorrect = nextScores.filter(Boolean).length;

    if (currentPatternIndex < patternQuestions.length - 1) {
      setAutoAdvanceMsg(fmt(t.step4.autoPatternNext, { next: currentPatternIndex + 2 }));
      setTimeout(() => {
        setAutoAdvanceMsg('');
        setCurrentPatternIndex(currentPatternIndex + 1);
      }, 500);
    } else {
      // Pattern matching is the intervening activity. Only then show recall.
      if (onSavePattern) {
        onSavePattern({
          selectedOption: optionId,
          isCorrect: totalCorrect >= 3,
          responseTimeMs: Date.now() - patternStartTime,
          roundAnswers: nextAnswers,
          roundScores: nextScores,
          totalScore: totalCorrect,
        });
      }
      setAutoAdvanceMsg(
        memoryPhase === 'intervening'
          ? (language === 'ko' ? '도형 과제가 완료되었습니다. 이제 기억나는 그림을 선택해 주세요.' : 'Pattern task complete. Now select the images you remember.')
          : t.step4.autoPatternAllDone
      );
      setTimeout(() => {
        setAutoAdvanceMsg('');
        setMemoryPhase(memoryPhase === 'intervening' ? 'recall' : 'study');
        setActiveTab('memory');
      }, 600);
    }
  };

  const handleToggleRecallWord = (w: string) => {
    let next: string[];
    if (selectedRecalledWords.includes(w)) {
      next = selectedRecalledWords.filter((x) => x !== w);
    } else {
      next = [...selectedRecalledWords, w];
    }
    setSelectedRecalledWords(next);
    setMemoryResponseSubmitted(false);
  };

  const handleSubmitVisualRecall = () => {
    const correctCount = selectedRecalledWords.filter((w) => (memoryWords as string[]).includes(w)).length;
    if (onSaveMemory) {
      onSaveMemory({
        wordsPresented: memoryWords,
        immediateRecalled: [],
        delayedRecalled: selectedRecalledWords,
        score: correctCount,
      });
    }
    setMemoryResponseSubmitted(true);
    setAutoAdvanceMsg(visualMemoryCopy.responseSaved);
    setTimeout(() => setAutoAdvanceMsg(''), 1800);
  };

  // Strict check: if any test is not completed, block moving to Step 5!
  const handleNextWithValidation = async () => {
    if (!clockResult && strokeCount < 3) {
      setErrorMessage(t.step4.errorClock);
      setActiveTab('clock');
      return;
    }
    if (patternRoundAnswers.length < patternQuestions.length) {
      setErrorMessage(fmt(t.step4.errorPattern, { done: patternRoundAnswers.length, total: patternQuestions.length }));
      setActiveTab('pattern');
      return;
    }
    if (!memoryResponseSubmitted) {
      setErrorMessage(t.step4.errorMemory);
      setActiveTab('memory');
      return;
    }
    if (!participantId) {
      setErrorMessage(t.step4.errorNoParticipant);
      setActiveTab('clock');
      return;
    }

    setErrorMessage('');
    setIsSaving(true);
    try {
      await onSaveSupabase({
        participantId,
        clockResult,
        patternResult: patternResult ?? null,
        memoryResult: memoryResult ?? null,
      });
      onNext(participantId);
    } catch (err) {
      console.error('[Step4] Supabase save failed:', err);
      setErrorMessage(t.step4.errorSave);
      setActiveTab('clock');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Friendly Guide Banner */}
      <div className="bg-purple-50/70 rounded-3xl p-5 sm:p-6 border border-purple-200 text-purple-950 flex items-start gap-3.5">
        <Info className="w-6 h-6 text-purple-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-black">{t.banners.step4Title}</h2>
          <p className="text-xs sm:text-sm text-purple-900 leading-relaxed font-medium">
            {t.step4.guide1}{' '}
            {t.step4.guide2}
            <strong>{t.step4.guideAuto}</strong>
            {t.step4.guide3}
          </p>
        </div>
      </div>

      {autoAdvanceMsg && (
        <div className="p-3.5 bg-purple-600 text-white rounded-2xl flex items-center gap-2 font-bold text-xs sm:text-sm shadow-md animate-fade-in">
          <Sparkles className="w-4 h-4 text-purple-200 animate-spin" />
          <span>{autoAdvanceMsg}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-rose-50 border-2 border-rose-300 text-rose-900 rounded-2xl flex items-center gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
          <p className="text-xs sm:text-sm font-black">{errorMessage}</p>
        </div>
      )}

      {/* Task Tabs (Purple) */}
      <div className="bg-white rounded-3xl p-2 sm:p-3 border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-1.5 flex-1">
          <button
            type="button"
            onClick={() => setActiveTab('protocol')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-1 sm:flex-none justify-center cursor-pointer ${
              activeTab === 'protocol'
                ? 'bg-purple-600 text-white shadow-xs font-black'
                : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{language === 'ko' ? '임상 프로토콜' : language === 'ja' ? 'プロトコル' : language === 'zh' ? '临床方案' : 'Protocol'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('clock')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-1 sm:flex-none justify-center cursor-pointer ${
              activeTab === 'clock'
                ? 'bg-purple-600 text-white shadow-xs font-black'
                : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{t.step4.tabClock}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(memoryPhase === 'study' ? 'memory' : 'pattern')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-1 sm:flex-none justify-center cursor-pointer ${
              activeTab === 'pattern'
                ? 'bg-purple-600 text-white shadow-xs font-black'
                : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{fmt(t.step4.tabPattern, { done: patternRoundAnswers.length })}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(memoryPhase === 'intervening' ? 'pattern' : 'memory')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition flex-1 sm:flex-none justify-center cursor-pointer ${
              activeTab === 'memory'
                ? 'bg-purple-600 text-white shadow-xs font-black'
                : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>{t.step4.tabMemory}</span>
          </button>
        </div>

        <span className="text-xs text-slate-500 font-bold px-3 hidden md:block">
          {t.step4.stepBadge}
        </span>
      </div>

      {activeTab === 'protocol' && (
        <ClinicalInstrumentPanel onStartClock={() => setActiveTab('clock')} language={language} />
      )}

      {/* TASK 1: Clock Drawing */}
      {activeTab === 'clock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">{fmt(t.step4.taskOf, { current: 1, total: 3 })}</span>
                <h3 className="text-lg sm:text-xl font-black text-slate-900">{t.step4.clockTitle}</h3>
              </div>
              <span className="text-xs font-black px-3 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200">
                {t.step4.clockTarget}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
              {t.step4.clockInstruction}
            </p>

            {/* Drawing Canvas Area */}
            <div className="relative flex flex-col items-center justify-center p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="bg-white rounded-2xl shadow-inner border border-slate-300 cursor-crosshair touch-none"
              />

              {/* Toolbar */}
              <div className="flex items-center justify-between w-full max-w-[320px] mt-3 gap-2">
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setTool('pen')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                      tool === 'pen' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <PenTool className="w-3.5 h-3.5" />
                    <span>{t.step4.pen}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('eraser')}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                      tool === 'eraser' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{t.step4.eraser}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearCanvas}
                    className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1 transition cursor-pointer"
                    title={t.buttons.clear}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.buttons.clear}</span>
                  </button>

                  <button
                    type="button"
                    onClick={drawSampleClock}
                    className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold rounded-xl border border-purple-200 flex items-center gap-1 transition cursor-pointer shadow-xs"
                    title={language === 'ko' ? '표준 11시 10분 시계 예시 도안 채우기' : 'Populate standard 11:10 sample clock template'}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                    <span>{t.buttons.sampleComplete ?? (language === 'ko' ? '예시 완성' : 'Sample Clock')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Complete Clock button: directly auto advances to pattern */}
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={handleCompleteClockAndAdvance}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-black rounded-xl shadow-md shadow-purple-600/25 transition flex items-center gap-2 cursor-pointer"
              >
                <span>{t.buttons.clockComplete}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Criteria Checklist Card with Real-Time Automated dCDT Scoring */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-5">
            <div className="pb-3 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm sm:text-base font-black text-slate-900">{t.step4.criteriaTitle}</h4>
                  <span className="text-[10px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200 inline-block mt-0.5">
                    ⚡ {language === 'ko' ? '실시간 dCDT 자동 판독 적용' : 'Real-Time dCDT Auto-Scored'}
                  </span>
                </div>
                <span className={`text-xs font-black px-2.5 py-1 rounded-full ${
                  officialClockScore === 2
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                }`}>
                  {fmt(t.step4.scoreFormat, { score: officialClockScore })}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                { 
                  key: 'hasAllNumbers' as const, 
                  title: t.step4.criterionNumbers, 
                  desc: t.step4.criterionNumbersDesc,
                  detail: language === 'ko'
                    ? `[자동 판독: 12개 섹터 중 ${clockEvalDetails.occupiedSectorsCount}개 영역에서 숫자 인지]`
                    : `[Auto: ${clockEvalDetails.occupiedSectorsCount}/12 sectors detected]`
                },
                { 
                  key: 'isClockwise' as const, 
                  title: t.step4.criterionOrder, 
                  desc: t.step4.criterionOrderDesc,
                  detail: language === 'ko'
                    ? `[자동 판독: 시계방향 방사형 균형성 ${criteria.isClockwise ? '충족' : '편향 감지'}]`
                    : `[Auto: Radial progression ${criteria.isClockwise ? 'balanced' : 'asymmetric'}]`
                },
                { 
                  key: 'isPositionsAccurate' as const, 
                  title: t.step4.criterionPositions, 
                  desc: t.step4.criterionPositionsDesc,
                  detail: language === 'ko'
                    ? `[자동 판독: 4대 앵커 12·3·6·9 중 ${clockEvalDetails.cardinalCount}개 위치 확인]`
                    : `[Auto: ${clockEvalDetails.cardinalCount}/4 cardinal anchors (12, 3, 6, 9)]`
                },
                { 
                  key: 'isHandsCorrect' as const, 
                  title: t.step4.criterionHands, 
                  desc: t.step4.criterionHandsDesc,
                  detail: language === 'ko'
                    ? `[자동 판독: 11시 시침(${clockEvalDetails.has11Hand ? 'O' : 'X'}), 2시(10분) 분침(${clockEvalDetails.has2Hand ? 'O' : 'X'})]`
                    : `[Auto: Hour 11 (${clockEvalDetails.has11Hand ? 'Yes' : 'No'}), Min 2 (${clockEvalDetails.has2Hand ? 'Yes' : 'No'})]`
                },
              ].map((item) => {
                const checked = criteria[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleToggleCriteria(item.key)}
                    className={`w-full p-3 rounded-2xl border-2 text-left transition flex items-start justify-between gap-3 cursor-pointer ${
                      checked
                        ? 'border-purple-600 bg-purple-50/60 text-purple-950'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs sm:text-sm font-bold text-slate-900">{item.title}</p>
                        <span className={`text-[10px] font-black px-1.5 py-0.2 rounded ${
                          checked ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {checked ? (language === 'ko' ? '충족' : 'Met') : (language === 'ko' ? '미흡' : 'Not Met')}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                      <p className="text-[10px] text-purple-700 font-semibold mt-1">{item.detail}</p>
                    </div>
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TASK 2: 4 Pattern Matching Tasks (with 3 additional rounds as requested) */}
      {activeTab === 'pattern' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-purple-600 uppercase tracking-wider">
                  {fmt(t.step4.patternTitle, { current: currentPatternIndex + 1, total: patternQuestions.length })}
                </span>
                <span className="text-[11px] font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                  {fmt(t.step4.completedQuestions, { n: patternRoundAnswers.length })}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 mt-0.5">{currentPattern.title}</h3>
            </div>

            {/* Stepper dots */}
            <div className="flex items-center gap-1.5">
              {patternQuestions.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentPatternIndex(idx)}
                  className={`w-7 h-7 rounded-lg text-xs font-black transition cursor-pointer ${
                    idx === currentPatternIndex
                      ? 'bg-purple-600 text-white shadow-xs'
                      : patternRoundAnswers[idx] !== undefined
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
            {currentPattern.description}
          </p>

          {/* 2x2 Question Matrix */}
          <div className="max-w-md mx-auto p-6 bg-slate-50 rounded-3xl border border-slate-200 space-y-4">
            <span className="text-xs font-bold text-slate-400 block text-center">{t.step4.patternMatrix}</span>
            <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
              <div className="aspect-square bg-white rounded-2xl border-2 border-slate-300 flex flex-col items-center justify-center p-3 text-center">
                <div className="text-xl font-black text-purple-700">{currentPattern.topRow[0]}</div>
              </div>

              <div className="aspect-square bg-white rounded-2xl border-2 border-slate-300 flex flex-col items-center justify-center p-3 text-center">
                <div className="text-xl font-black text-indigo-700">{currentPattern.topRow[1]}</div>
              </div>

              <div className="aspect-square bg-white rounded-2xl border-2 border-slate-300 flex flex-col items-center justify-center p-3 text-center">
                <div className="text-xl font-black text-purple-700">{currentPattern.bottomRow[0]}</div>
              </div>

              <div className="aspect-square bg-purple-50 rounded-2xl border-2 border-dashed border-purple-400 flex items-center justify-center p-3 text-center">
                <span className="text-3xl font-black text-purple-600 animate-pulse">?</span>
              </div>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3 pt-2">
            <span className="text-xs sm:text-sm font-bold text-slate-700 block text-center">
              {t.step4.patternInstruction}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
              {currentPattern.options.map((opt, optIndex) => {
                const isSelected = patternRoundAnswers[currentPatternIndex] === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPatternOption(opt.id)}
                    className={`p-4 rounded-2xl border-2 flex flex-col items-center justify-center gap-2.5 transition cursor-pointer shadow-xs ${
                      isSelected
                        ? 'border-purple-600 bg-purple-600 text-white shadow-md shadow-purple-600/30'
                        : 'border-slate-300 bg-white hover:border-purple-500 hover:bg-purple-50/40 text-slate-900'
                    }`}
                  >
                    <span className={`text-xs font-black uppercase tracking-wider ${
                      isSelected ? 'text-white' : 'text-purple-700'
                    }`}>
                      {fmt(t.step4.optionPrefix, { letter: String.fromCharCode(65 + optIndex) })}
                    </span>
                    <div className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-2xl font-black transition-all ${
                      isSelected
                        ? 'bg-white/20 border-white text-white'
                        : 'bg-purple-50 border-purple-400 text-purple-900'
                    }`}>
                      {opt.symbol}
                    </div>
                    <span className={`text-xs font-bold text-center leading-snug px-1 ${
                      isSelected ? 'text-purple-100' : 'text-slate-900'
                    }`}>
                      {opt.shapeName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TASK 3: Memory Recall Task */}
      {activeTab === 'memory' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">{fmt(t.step4.taskOf, { current: 3, total: 3 })}</span>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">{t.step4.memoryTitle}</h3>
            </div>
            <span className="text-xs font-black px-3 py-1 rounded-full bg-purple-100 text-purple-800">
              {memoryPhase === 'study' ? visualMemoryCopy.proprietary : fmt(t.step4.memoryScore, { score: selectedRecalledWords.length })}
            </span>
          </div>

          {memoryPhase === 'study' ? (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-center">
                <p className="text-sm font-black text-violet-950">{visualMemoryCopy.studyTitle}</p>
                <p className="mt-1 text-xs leading-relaxed text-violet-900">{visualMemoryCopy.studyIntro}</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {visualMemoryItems.filter((item) => item.isTarget).map((item) => (
                  <div key={item.key} className="rounded-3xl border-2 border-violet-200 bg-white p-4 text-center shadow-sm">
                    <span aria-hidden="true" className="text-5xl sm:text-6xl">{item.icon}</span>
                    <p className="mt-3 text-xs font-black text-slate-800">{item.label}</p>
                  </div>
                ))}
              </div>
              <button type="button" onClick={handleStartInterveningTask} className="mx-auto flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-xs font-black text-white transition hover:bg-purple-800">
                {visualMemoryCopy.studyAction}<ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : memoryPhase === 'intervening' ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center text-sm font-bold text-amber-950">
              Complete the pattern task before returning to image recall.
            </div>
          ) : (
            <>
          <p className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
            {visualMemoryCopy.recallIntro}
          </p>

          <div className="max-w-xl mx-auto space-y-3">
            <span className="text-xs font-bold text-slate-600 block">
              {t.step4.memoryInstruction}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {visualMemoryItems.map((item) => {
                const isSelected = selectedRecalledWords.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleToggleRecallWord(item.key)}
                    className={`p-3 rounded-2xl border-2 text-center font-bold text-xs sm:text-sm flex flex-col items-center gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50 text-purple-950 ring-2 ring-purple-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span aria-hidden="true" className="text-4xl">{item.icon}</span>
                    <span>{item.label}</span>
                    <span className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-black ${
                      isSelected ? 'bg-purple-600 text-white' : 'border border-slate-300'
                    }`}>
                      {isSelected ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={handleSubmitVisualRecall} className="mx-auto flex items-center gap-2 rounded-xl bg-purple-700 px-5 py-3 text-xs font-black text-white transition hover:bg-purple-800">
              <Check className="h-4 w-4" />{memoryResponseSubmitted ? visualMemoryCopy.responseSaved : visualMemoryCopy.recallAction}
            </button>
          </div>
            </>
          )}
        </div>
      )}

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
              <span>{t.buttons.next} (4/6)</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
