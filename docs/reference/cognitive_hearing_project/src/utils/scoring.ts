import { 
  AgeGroup, 
  CognitiveClockResult, 
  CognitiveMemoryResult, 
  CognitivePatternResult, 
  Language, 
  SoundScreeningResult 
} from '../types';

/**
 * ============================================================================
 * ENTERPRISE CLINICAL SCORING STANDARDS & METRICS
 * ============================================================================
 * 
 * Standards Referenced:
 * 1. World Health Organization (WHO 2021): World Report on Hearing
 *    - 4-Frequency Pure Tone Average (PTA-4: 500, 1000, 2000, 4000 Hz)
 *    - Better-Ear Hearing Loss Grading (Grades 0 to 6 + Unilateral)
 * 2. American Speech-Language-Hearing Association (ASHA):
 *    - Pure-Tone Screening Protocol (Pass/Refer at 1000, 2000, 4000 Hz at <= 25 dB HL)
 * 3. Borson et al. (2000, 2006): Standard Mini-Cog© Scoring Algorithm
 *    - 3-Item Delayed Word Recall (0-3 points)
 *    - Clock Drawing Test (CDT: Binary 0 or 2 points)
 *    - Total Mini-Cog Score (0-5 points, Cutoff <= 2 for Positive Screen)
 * 4. Hearing Handicap Inventory for the Elderly (HHIE-S / K-HHIE):
 *    - Ventry & Weinstein (1982) / Newman (1990) / Koo & Kim (2000)
 *    - 0-16%: No Handicap; 18-42%: Mild-Moderate; >42%: Severe Handicap
 * 5. FDA & AAO-HNS Otologic Red Flags for Medical Referral:
 *    - Interaural Asymmetry >= 15 dB, Drainage, Chronic Otitis, Tympanic Perforation
 * 6. WAIS-IV / Raven's Progressive Matrices:
 *    - Perceptual Reasoning / Matrix Induction Index (0-4 points)
 * 7. The Lancet Commission on Dementia Prevention (Livingston et al., 2020/2024):
 *    - Dual Sensory-Cognitive Risk Stratification (Hearing Loss as #1 Modifiable Risk)
 * ============================================================================
 */

export interface HearingQuestionnaireScore {
  hasResponses: boolean;
  totalScore: number;
  maxScore: number;
  percentageScore: number; // 0 to 100%
  handicapLevel: 'None' | 'Mild-Moderate' | 'Severe';
  handicapLabelEn: string;
  handicapLabelKo: string;
  otologicRedFlags: string[];
  hasOtologicRedFlags: boolean;
  subdomainScores?: Record<string, { score: number; max: number; percentage: number }>;
}

export interface SoundScreeningMetrics {
  isTested: boolean;
  leftTested: boolean;
  rightTested: boolean;
  leftPta4: number | null; // dB HL (null when left ear not tested)
  rightPta4: number | null; // dB HL (null when right ear not tested)
  betterEarPta4: number | null; // dB HL (null when sound screening not taken)
  poorerEarPta4: number | null; // dB HL
  leftHfPta: number | null; // High-frequency PTA (3000, 4000, 8000 Hz)
  rightHfPta: number | null;
  asymmetryDb: number | null; // |Left PTA-4 - Right PTA-4| when both ears tested
  isAsymmetric: boolean; // >= 15 dB asymmetry flag
  whoGrade: 0 | 1 | 2 | 3 | 4 | 5 | 6 | null;
  whoClassificationEn: string;
  whoClassificationKo: string;
  isUnilateral: boolean;
  ashaScreeningStatus: 'Pass' | 'Refer' | 'Incomplete';
  ashaStatusLabelEn: string;
  ashaStatusLabelKo: string;
}

export interface MiniCogScore {
  isTested: boolean; // At least one Mini-Cog subtest (Recall or Clock) completed
  isComplete: boolean; // Both Recall and Clock completed
  wordRecallScore: number | null; // 0 to 3 points, or null when not tested
  clockScore: 0 | 2 | null; // 0 (Abnormal), 2 (Normal), or null when not tested
  totalScore: number | null; // 0 to 5 points when complete, or null when incomplete/untested
  isPositiveScreen: boolean; // Total <= 2 indicates cognitive impairment risk (when evaluated)
  statusEn: string;
  statusKo: string;
  clinicalInterpretationEn: string;
  clinicalInterpretationKo: string;
}

export interface CognitiveMetrics {
  isAnyTested: boolean;
  isPatternTested: boolean;
  isMemoryTested: boolean;
  miniCog: MiniCogScore;
  matrixReasoningScore: number | null; // 0 to 4, or null when not tested
  matrixReasoningPercentage: number | null;
  matrixReasoningLabelEn: string;
  matrixReasoningLabelKo: string;
  visualMemoryScore: number | null; // 0 to 3, or null when not tested
  visualMemoryPercentage: number | null;
  visualMemoryLabelEn: string;
  visualMemoryLabelKo: string;
  globalCognitiveIndex: number | null; // 0 to 100 composite index, or null when no cognitive task taken
  globalCognitiveTierEn:
    | 'Normal Cognitive Range'
    | 'Borderline / Mild Vulnerability'
    | 'Elevated Impairment Risk'
    | 'Not Tested';
  globalCognitiveTierKo: string;
}

export interface DualSensoryCognitiveRisk {
  riskTier:
    | 'Low Risk'
    | 'Isolated Auditory Risk'
    | 'Isolated Cognitive Risk'
    | 'Dual Sensory-Cognitive High Risk'
    | 'Partial Screen'
    | 'Incomplete';
  riskTierEn: string;
  riskTierKo: string;
  riskColor: string; // Tailwind color token ('emerald' | 'amber' | 'indigo' | 'rose' | 'slate')
  clinicalActionPlanEn: string[];
  clinicalActionPlanKo: string[];
  lancetCommissionInsightEn: string;
  lancetCommissionInsightKo: string;
}

export interface AssessmentSummary {
  // Legacy presentation fields preserved for backward compatibility
  audioWellnessLevel: number; // 1 to 5
  hearingDiscomfortLabel: string;
  hearingCareIndex: number; // 0 to 100
  cognitiveHealthIndex: number; // 0 to 100
  questionnaireScoreRatio: number;
  questionnaireTotalAnswered: number;
  hearingRiskFlags: string[];
  cognitiveStatus: string;
  recommendations: string[];
  disclaimer: string;
  soundResponseCount: number;
  clockReviewRecorded: boolean;

  // Enterprise Clinical Standard Scores
  hearingQuestionnaire: HearingQuestionnaireScore;
  soundScreening: SoundScreeningMetrics;
  cognitive: CognitiveMetrics;
  dualRisk: DualSensoryCognitiveRisk;
}

/**
 * Maps consumer hardware relative volume step (40, 50, 60, 70) from Step 3
 * to estimated screening dB HL equivalents (15, 30, 45, 60 dB HL).
 * Direct dB HL values (< 40) are preserved as-is.
 */
function volumeStepToEstimatedDbHl(volumeLevel: number): number {
  if (volumeLevel < 40) return volumeLevel;
  if (volumeLevel <= 40) return 15;
  if (volumeLevel <= 50) return 30;
  if (volumeLevel <= 60) return 45;
  return 60;
}

/**
 * 1. Hearing Questionnaire Clinical Scoring (K-HHIE / HHIE-S Standard)
 */
export function calculateHearingQuestionnaireScore(
  ageGroup: AgeGroup,
  answers: Record<number, string>
): HearingQuestionnaireScore {
  const redFlags: string[] = [];
  const entries = Object.entries(answers);
  const totalAnswered = entries.length;

  if (totalAnswered === 0) {
    return {
      hasResponses: false,
      totalScore: 0,
      maxScore: 100,
      percentageScore: 0,
      handicapLevel: 'None',
      handicapLabelEn: 'No responses recorded',
      handicapLabelKo: '문진 미실시',
      otologicRedFlags: [],
      hasOtologicRedFlags: false,
    };
  }

  let totalScore = 0;
  let maxPossibleScore = 0;

  if (ageGroup === 'adult') {
    // Adult K-HHIE 41-item questionnaire
    // Yes = 4, Sometimes = 2, No = 0
    entries.forEach(([qIdStr, val]) => {
      const qId = Number(qIdStr);
      maxPossibleScore += 4;
      if (val === '예' || val === 'Yes') {
        totalScore += 4;
      } else if (val === '가끔' || val === 'Sometimes') {
        totalScore += 2;
      }

      // Check Otologic Red Flags (FDA / AAO-HNS criteria)
      if (qId === 37 && (val === '예' || val === 'Yes')) {
        redFlags.push('History of chronic otitis media / frequent ear infections');
      }
      if (qId === 38 && (val === '예' || val === 'Yes')) {
        redFlags.push('History of tympanic membrane perforation (ruptured eardrum)');
      }
      if (qId === 39 && (val === '예' || val === 'Yes')) {
        redFlags.push('Active fluid drainage/otorrhea within previous 90 days');
      }
      if (qId === 31 && (val === '오른쪽이 더 잘 들림' || val === '왼쪽이 더 잘 들림' || val.includes('better'))) {
        redFlags.push('Perceived interaural hearing asymmetry (one ear distinctly poorer)');
      }
    });
  } else if (ageGroup === 'adolescent') {
    // Adolescent screening (Sekhar et al., 2014)
    // 13 items scored 0 or 1
    entries.forEach(([_, val]) => {
      maxPossibleScore += 1;
      if (val === '예' || val === 'Yes') {
        totalScore += 1;
      }
    });
  } else {
    // Infant screening (milestone & high-risk registry)
    entries.forEach(([qIdStr, val]) => {
      const qId = Number(qIdStr);
      maxPossibleScore += 1;
      if (val === '예' || val === 'Yes') {
        totalScore += 1;
      }
      // NICU stay > 5 days (JCIH 2019 high-risk criterion)
      if (qId === 6 && (val === '예' || val === 'Yes')) {
        redFlags.push('NICU stay >= 5 days (JCIH neonatal high-risk registry)');
      }
      if (qId === 5 && (val === '아니오' || val === 'No')) {
        redFlags.push('Did not pass initial newborn hearing screening');
      }
    });
  }

  const percentageScore = maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0;

  // HHIE-S Standard Cutoffs:
  // 0-16%: No handicap
  // 18-42%: Mild-to-moderate handicap
  // > 42%: Severe handicap
  let handicapLevel: 'None' | 'Mild-Moderate' | 'Severe' = 'None';
  let handicapLabelEn = 'No / Minimal Perceived Handicap';
  let handicapLabelKo = '정상 / 청각 불편감 없음';

  if (percentageScore > 42) {
    handicapLevel = 'Severe';
    handicapLabelEn = 'Significant / Severe Hearing Handicap';
    handicapLabelKo = '고도 청각 장애 인지 (정밀 청력검사 필수)';
  } else if (percentageScore >= 18) {
    handicapLevel = 'Mild-Moderate';
    handicapLabelEn = 'Mild-to-Moderate Hearing Handicap';
    handicapLabelKo = '경도~중등도 청각 불편감 (이비인후과 상담 권장)';
  }

  return {
    hasResponses: true,
    totalScore,
    maxScore: maxPossibleScore,
    percentageScore,
    handicapLevel,
    handicapLabelEn,
    handicapLabelKo,
    otologicRedFlags: redFlags,
    hasOtologicRedFlags: redFlags.length > 0,
  };
}

/**
 * 2. Pure-Tone Sound Screening Scoring (WHO 2021 & ASHA Standards)
 */
export function calculateSoundScreeningMetrics(
  soundResults: SoundScreeningResult[]
): SoundScreeningMetrics {
  const leftResults = soundResults.filter((r) => r.ear === 'left');
  const rightResults = soundResults.filter((r) => r.ear === 'right');
  const leftTested = leftResults.length > 0;
  const rightTested = rightResults.length > 0;
  const isTested = leftTested || rightTested;

  if (!isTested) {
    return {
      isTested: false,
      leftTested: false,
      rightTested: false,
      leftPta4: null,
      rightPta4: null,
      betterEarPta4: null,
      poorerEarPta4: null,
      leftHfPta: null,
      rightHfPta: null,
      asymmetryDb: null,
      isAsymmetric: false,
      whoGrade: null,
      whoClassificationEn: 'Sound screening not completed',
      whoClassificationKo: '순음 선별검사 미실시',
      isUnilateral: false,
      ashaScreeningStatus: 'Incomplete',
      ashaStatusLabelEn: 'Screening incomplete',
      ashaStatusLabelKo: '검사 미완료',
    };
  }

  // Helper: Find lowest estimated dB HL threshold where participant heard tone at given frequency
  const getTestedThreshold = (earResults: SoundScreeningResult[], freq: number): number | null => {
    const heardTrials = earResults.filter((r) => r.frequency === freq && r.heard);
    if (heardTrials.length > 0) {
      const minStep = Math.min(...heardTrials.map((r) => r.volumeLevel));
      return volumeStepToEstimatedDbHl(minStep);
    }
    const anyTested = earResults.filter((r) => r.frequency === freq);
    if (anyTested.length > 0) {
      // Tested at frequency but never heard -> step above highest tested level
      const maxStep = Math.max(...anyTested.map((r) => r.volumeLevel));
      return volumeStepToEstimatedDbHl(maxStep) + 15;
    }
    return null;
  };

  const computeEarAverage = (earResults: SoundScreeningResult[], freqs: number[]): number | null => {
    const values = freqs
      .map((f) => getTestedThreshold(earResults, f))
      .filter((v): v is number => v !== null);
    if (values.length === 0) return null;
    return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
  };

  // PTA-4 frequencies: 500, 1000, 2000, 4000 Hz (WHO standard)
  const ptaFrequencies = [500, 1000, 2000, 4000];
  const hfFrequencies = [3000, 4000, 5000, 8000];

  const leftPta4 = computeEarAverage(leftResults, ptaFrequencies);
  const rightPta4 = computeEarAverage(rightResults, ptaFrequencies);

  const leftHfPta = computeEarAverage(leftResults, hfFrequencies);
  const rightHfPta = computeEarAverage(rightResults, hfFrequencies);

  const availablePtas = [leftPta4, rightPta4].filter((v): v is number => v !== null);
  const betterEarPta4 = availablePtas.length > 0 ? Math.min(...availablePtas) : null;
  const poorerEarPta4 = availablePtas.length > 0 ? Math.max(...availablePtas) : null;

  const asymmetryDb =
    leftPta4 !== null && rightPta4 !== null ? Math.abs(leftPta4 - rightPta4) : null;
  const isAsymmetric = asymmetryDb !== null && asymmetryDb >= 15; // AAO-HNS / FDA >= 15 dB threshold

  // WHO 2021 Grades of Hearing Loss (Better Hearing Ear PTA-4)
  let whoGrade: 0 | 1 | 2 | 3 | 4 | 5 | 6 | null = null;
  let whoClassificationEn = 'Sound screening incomplete';
  let whoClassificationKo = '순음 선별검사 미완료';
  const isUnilateral =
    betterEarPta4 !== null && poorerEarPta4 !== null && betterEarPta4 < 20 && poorerEarPta4 >= 35;

  if (betterEarPta4 !== null) {
    whoGrade = 0;
    whoClassificationEn = 'Normal Hearing (< 20 dB HL)';
    whoClassificationKo = '정상 청력 (20 dB 미만)';

    if (betterEarPta4 >= 95) {
      whoGrade = 6;
      whoClassificationEn = 'Grade 6: Complete / Total Hearing Loss (>= 95 dB)';
      whoClassificationKo = '6등급: 전농 / 완전 청력 손실 (95 dB 이상)';
    } else if (betterEarPta4 >= 80) {
      whoGrade = 5;
      whoClassificationEn = 'Grade 5: Profound Hearing Loss (80 to < 95 dB)';
      whoClassificationKo = '5등급: 심도 난청 (80~95 dB 미만)';
    } else if (betterEarPta4 >= 65) {
      whoGrade = 4;
      whoClassificationEn = 'Grade 4: Severe Hearing Loss (65 to < 80 dB)';
      whoClassificationKo = '4등급: 고도 난청 (65~80 dB 미만)';
    } else if (betterEarPta4 >= 50) {
      whoGrade = 3;
      whoClassificationEn = 'Grade 3: Moderately Severe Hearing Loss (50 to < 65 dB)';
      whoClassificationKo = '3등급: 중고도 난청 (50~65 dB 미만)';
    } else if (betterEarPta4 >= 35) {
      whoGrade = 2;
      whoClassificationEn = 'Grade 2: Moderate Hearing Loss (35 to < 50 dB)';
      whoClassificationKo = '2등급: 중등도 난청 (35~50 dB 미만)';
    } else if (betterEarPta4 >= 20) {
      whoGrade = 1;
      whoClassificationEn = 'Grade 1: Mild Hearing Loss (20 to < 35 dB)';
      whoClassificationKo = '1등급: 경도 난청 (20~35 dB 미만)';
    } else if (isUnilateral && poorerEarPta4 !== null) {
      whoClassificationEn = `Unilateral Hearing Loss (Better ear: ${betterEarPta4} dB, Poorer ear: ${poorerEarPta4} dB)`;
      whoClassificationKo = `일측성 난청 (양호 귀: ${betterEarPta4} dB, 불량 귀: ${poorerEarPta4} dB)`;
    }
  }

  // ASHA Screening Protocol (Pass / Refer):
  // Pass: 1000, 2000, 4000 Hz heard at <= 25 dB HL equivalent in both ears
  const ashaFreqs = [1000, 2000, 4000];
  let missedAsha = false;
  let allAshaTestedBothEars = true;
  let anyAshaTested = false;

  ashaFreqs.forEach((freq) => {
    const leftHeard = leftResults.some(
      (r) => r.frequency === freq && r.heard && volumeStepToEstimatedDbHl(r.volumeLevel) <= 25
    );
    const rightHeard = rightResults.some(
      (r) => r.frequency === freq && r.heard && volumeStepToEstimatedDbHl(r.volumeLevel) <= 25
    );
    const isLeftFreqTested = leftResults.some((r) => r.frequency === freq);
    const isRightFreqTested = rightResults.some((r) => r.frequency === freq);

    if (isLeftFreqTested || isRightFreqTested) anyAshaTested = true;
    if (!isLeftFreqTested || !isRightFreqTested) allAshaTestedBothEars = false;
    if (isLeftFreqTested && !leftHeard) missedAsha = true;
    if (isRightFreqTested && !rightHeard) missedAsha = true;
  });

  const ashaScreeningStatus: 'Pass' | 'Refer' | 'Incomplete' = !anyAshaTested
    ? 'Incomplete'
    : missedAsha
    ? 'Refer'
    : allAshaTestedBothEars
    ? 'Pass'
    : 'Incomplete';

  const ashaStatusLabelEn =
    ashaScreeningStatus === 'Pass'
      ? 'Pass (Core speech frequencies intact)'
      : ashaScreeningStatus === 'Refer'
      ? 'Refer (Diagnostic audiometry indicated)'
      : 'Screening incomplete';

  const ashaStatusLabelKo =
    ashaScreeningStatus === 'Pass'
      ? '통과 (주요 대화 주파수 인지 양호)'
      : ashaScreeningStatus === 'Refer'
      ? '의뢰 권고 (정밀 순음청력검사 권장)'
      : '검사 미완료';

  return {
    isTested,
    leftTested,
    rightTested,
    leftPta4,
    rightPta4,
    betterEarPta4,
    poorerEarPta4,
    leftHfPta,
    rightHfPta,
    asymmetryDb,
    isAsymmetric,
    whoGrade,
    whoClassificationEn,
    whoClassificationKo,
    isUnilateral,
    ashaScreeningStatus,
    ashaStatusLabelEn,
    ashaStatusLabelKo,
  };
}

/**
 * 3. Mini-Cog Standard Cognitive Scoring (Borson et al., 2000/2006)
 */
export function calculateMiniCogScore(
  clockResult: CognitiveClockResult | null,
  memoryScore?: number | null
): MiniCogScore {
  const isClockTested = clockResult !== null;
  const isMemoryTested = typeof memoryScore === 'number';
  const isTested = isClockTested || isMemoryTested;
  const isComplete = isClockTested && isMemoryTested;

  const wordRecallScore = isMemoryTested ? Math.max(0, Math.min(3, Math.round(memoryScore))) : null;

  let clockScore: 0 | 2 | null = null;
  if (clockResult) {
    if (
      clockResult.score === 2 ||
      (clockResult.hasAllNumbers &&
        clockResult.isClockwise &&
        clockResult.isPositionsAccurate &&
        clockResult.isHandsCorrect)
    ) {
      clockScore = 2;
    } else {
      clockScore = 0;
    }
  }

  if (!isTested) {
    return {
      isTested: false,
      isComplete: false,
      wordRecallScore: null,
      clockScore: null,
      totalScore: null,
      isPositiveScreen: false,
      statusEn: 'Not Tested',
      statusKo: '검사 미실시',
      clinicalInterpretationEn:
        'Mini-Cog cognitive screening tasks (Delayed Word Recall and Clock Drawing) were not completed during this session.',
      clinicalInterpretationKo:
        '이번 세션에서 Mini-Cog 인지 선별 과제(지연 단어 회상 및 시계 그리기)가 실시되지 않았습니다.',
    };
  }

  if (!isComplete) {
    const zeroRecallPositive = wordRecallScore === 0;
    return {
      isTested: true,
      isComplete: false,
      wordRecallScore,
      clockScore,
      totalScore: null,
      isPositiveScreen: zeroRecallPositive,
      statusEn: 'Incomplete (Partial Subtests)',
      statusKo: '부분 완료 (일부 과제 미실시)',
      clinicalInterpretationEn:
        'Only one of the two Mini-Cog subtests (3-Item Delayed Recall + Clock Drawing) was completed. Complete both tasks for a validated 5-point Mini-Cog classification.',
      clinicalInterpretationKo:
        'Mini-Cog 두 가지 하위 과제(3단어 지연 회상 및 시계 그리기) 중 일부만 완료되었습니다. 공인 5점 만점 판정을 위해 두 과제를 모두 완료해 주세요.',
    };
  }

  // Both Recall and Clock completed -> Standard Borson 0-5 Score
  const totalScore = (wordRecallScore as number) + (clockScore as 0 | 2);
  const isPositiveScreen = totalScore <= 2;

  let statusEn = 'Negative Screen (Low Risk)';
  let statusKo = '음성 선별 (인지저하 저위험군)';
  let clinicalInterpretationEn =
    'Mini-Cog score is within the normal screening range (3-5 points). Low likelihood of dementia; continue routine annual health tracking.';
  let clinicalInterpretationKo =
    'Mini-Cog 점수가 정상 선별 범위(3~5점)입니다. 인지기능 저하 가능성이 낮으며 정기적인 건강 추적 관리를 권장합니다.';

  if (isPositiveScreen) {
    statusEn = 'Positive Screen (Elevated Impairment Risk)';
    statusKo = '양성 선별 (인지기능 정밀평가 권고)';
    clinicalInterpretationEn =
      'Mini-Cog score is <= 2 points (sensitivity 76-99%, specificity 89-93% for cognitive impairment). Formal neurocognitive evaluation (MoCA / MMSE / Neurology consult) is indicated.';
    clinicalInterpretationKo =
      'Mini-Cog 점수가 2점 이하로 인지저하 선별 양성 기준에 해당합니다. 공인 전문의료기관의 정밀 신경인지검사(MoCA/MMSE 및 신경과 진료)를 적극 권고합니다.';
  }

  return {
    isTested: true,
    isComplete: true,
    wordRecallScore,
    clockScore,
    totalScore,
    isPositiveScreen,
    statusEn,
    statusKo,
    clinicalInterpretationEn,
    clinicalInterpretationKo,
  };
}

/**
 * 4. Multi-Domain Cognitive Metrics (Mini-Cog + WAIS Matrix Reasoning + Visual Memory)
 */
export function calculateCognitiveMetrics(
  clockResult: CognitiveClockResult | null,
  memoryResult?: CognitiveMemoryResult | null,
  patternResult?: CognitivePatternResult | null,
  rawMemoryScore?: number
): CognitiveMetrics {
  const isMemoryTested = memoryResult != null || typeof rawMemoryScore === 'number';
  const actualMemoryScore: number | null =
    memoryResult != null
      ? memoryResult.score
      : typeof rawMemoryScore === 'number'
      ? rawMemoryScore
      : null;

  const miniCog = calculateMiniCogScore(clockResult, actualMemoryScore);

  // Matrix Reasoning (WAIS-IV / Raven's RPM model): 0 to 4 points (only when patternResult exists)
  const isPatternTested = patternResult != null;
  let matrixReasoningScore: number | null = null;
  let matrixReasoningPercentage: number | null = null;
  let matrixReasoningLabelEn = 'Not tested';
  let matrixReasoningLabelKo = '미실시';

  if (patternResult != null) {
    matrixReasoningScore =
      patternResult.totalScore ??
      (patternResult.roundScores
        ? patternResult.roundScores.filter(Boolean).length
        : patternResult.isCorrect
        ? 4
        : 0);
    matrixReasoningPercentage = Math.round((matrixReasoningScore / 4) * 100);

    matrixReasoningLabelEn = 'Intact Abstract Reasoning (3/4)';
    matrixReasoningLabelKo = '추상 규칙 추론 양호 (3/4)';
    if (matrixReasoningScore === 4) {
      matrixReasoningLabelEn = 'Superior Visual Pattern Reasoning (4/4)';
      matrixReasoningLabelKo = '최상급 시각 패턴 추론 (4/4 만점)';
    } else if (matrixReasoningScore === 2) {
      matrixReasoningLabelEn = 'Borderline Fluid Reasoning (2/4)';
      matrixReasoningLabelKo = '경계선 시공간 유동 추론 (2/4)';
    } else if (matrixReasoningScore <= 1) {
      matrixReasoningLabelEn = 'Pattern Induction Deficit (<= 1/4)';
      matrixReasoningLabelKo = '패턴 규칙 귀납 저하 (1점 이하)';
    }
  }

  // Visual Recognition Memory: 0 to 3 points (only when memoryResult / rawMemoryScore exists)
  let visualMemoryScore: number | null = null;
  let visualMemoryPercentage: number | null = null;
  let visualMemoryLabelEn = 'Not tested';
  let visualMemoryLabelKo = '미실시';

  if (actualMemoryScore !== null) {
    visualMemoryScore = Math.max(0, Math.min(3, actualMemoryScore));
    visualMemoryPercentage = Math.round((visualMemoryScore / 3) * 100);

    visualMemoryLabelEn = 'Intact Delayed Visual Recall (3/3)';
    visualMemoryLabelKo = '지연 시각 회상 양호 (3/3)';
    if (visualMemoryScore === 2) {
      visualMemoryLabelEn = 'Mild Delayed Retention Strain (2/3)';
      visualMemoryLabelKo = '경미한 지연 기억 부담 (2/3)';
    } else if (visualMemoryScore <= 1) {
      visualMemoryLabelEn = 'Visual Episodic Retrieval Deficit (<= 1/3)';
      visualMemoryLabelKo = '일화 시각 회상 저하 (1점 이하)';
    }
  }

  const isAnyTested = clockResult !== null || isMemoryTested || isPatternTested;

  if (!isAnyTested) {
    return {
      isAnyTested: false,
      isPatternTested: false,
      isMemoryTested: false,
      miniCog,
      matrixReasoningScore: null,
      matrixReasoningPercentage: null,
      matrixReasoningLabelEn,
      matrixReasoningLabelKo,
      visualMemoryScore: null,
      visualMemoryPercentage: null,
      visualMemoryLabelEn,
      visualMemoryLabelKo,
      globalCognitiveIndex: null,
      globalCognitiveTierEn: 'Not Tested',
      globalCognitiveTierKo: '인지검사 미실시',
    };
  }

  // Composite Global Cognitive Index (GCI): normalized 0-100 across completed cognitive tasks
  let weightedSum = 0;
  let maxWeight = 0;

  if (miniCog.totalScore !== null) {
    weightedSum += (miniCog.totalScore / 5) * 50;
    maxWeight += 50;
  } else if (miniCog.clockScore !== null) {
    weightedSum += (miniCog.clockScore / 2) * 25;
    maxWeight += 25;
  }

  if (matrixReasoningScore !== null) {
    weightedSum += (matrixReasoningScore / 4) * 25;
    maxWeight += 25;
  }

  if (visualMemoryScore !== null) {
    weightedSum += (visualMemoryScore / 3) * 25;
    maxWeight += 25;
  }

  const globalCognitiveIndex = maxWeight > 0 ? Math.round((weightedSum / maxWeight) * 100) : 0;

  let globalCognitiveTierEn:
    | 'Normal Cognitive Range'
    | 'Borderline / Mild Vulnerability'
    | 'Elevated Impairment Risk' = 'Normal Cognitive Range';
  let globalCognitiveTierKo = '정상 인지기능 범위';

  if (globalCognitiveIndex < 50 || miniCog.isPositiveScreen) {
    globalCognitiveTierEn = 'Elevated Impairment Risk';
    globalCognitiveTierKo = '인지기능 정밀평가 권고';
  } else if (globalCognitiveIndex < 75) {
    globalCognitiveTierEn = 'Borderline / Mild Vulnerability';
    globalCognitiveTierKo = '경계선 / 주기적 모니터링 필요';
  }

  return {
    isAnyTested: true,
    isPatternTested,
    isMemoryTested,
    miniCog,
    matrixReasoningScore,
    matrixReasoningPercentage,
    matrixReasoningLabelEn,
    matrixReasoningLabelKo,
    visualMemoryScore,
    visualMemoryPercentage,
    visualMemoryLabelEn,
    visualMemoryLabelKo,
    globalCognitiveIndex,
    globalCognitiveTierEn,
    globalCognitiveTierKo,
  };
}

/**
 * 5. Integrated Dual Sensory-Cognitive Risk Engine (Lancet Commission 2024 Benchmark)
 */
export function calculateDualSensoryCognitiveRisk(
  hearingScore: HearingQuestionnaireScore,
  soundMetrics: SoundScreeningMetrics,
  cognitiveMetrics: CognitiveMetrics
): DualSensoryCognitiveRisk {
  const hasAnyHearingData = hearingScore.hasResponses || soundMetrics.isTested;
  const hasAnyCognitiveData = cognitiveMetrics.isAnyTested;

  if (!hasAnyHearingData && !hasAnyCognitiveData) {
    return {
      riskTier: 'Incomplete',
      riskTierEn: 'Screening Incomplete: Pending Assessment Data',
      riskTierKo: '선별검사 미완료: 평가 데이터 대기 중',
      riskColor: 'slate',
      clinicalActionPlanEn: [
        'Complete the Hearing Questionnaire and Pure-Tone Sound Screening in a quiet environment.',
        'Complete the Neurocognitive Screening tasks (Clock Drawing, Pattern Matrix, and Delayed Recall).',
        'Review your integrated Lancet Commission 2024 dual-risk stratification once tasks are recorded.',
      ],
      clinicalActionPlanKo: [
        '조용한 환경에서 청각 문진 및 순음 소리 인지 선별검사를 완료해 주세요.',
        '신경인지 선별 과제(시계 그리기, 패턴 매트릭스, 단어 지연 회상)를 완료해 주세요.',
        '모든 선별 항목 기록 후 란셋 위원회(2024) 기준 통합 위험도 분석 결과를 확인하세요.',
      ],
      lancetCommissionInsightEn:
        'No hearing or cognitive screening responses have been recorded yet. Complete the assessment steps to evaluate auditory and neurocognitive risk indicators.',
      lancetCommissionInsightKo:
        '아직 기록된 청각 및 인지 선별검사 응답이 없습니다. 정확한 청각·인지 복합 위험도 계층화를 위해 검사 단계를 진행해 주세요.',
    };
  }

  const isHearingImpaired =
    (soundMetrics.isTested &&
      ((soundMetrics.whoGrade !== null && soundMetrics.whoGrade >= 1) ||
        (soundMetrics.betterEarPta4 !== null && soundMetrics.betterEarPta4 >= 25) ||
        soundMetrics.isAsymmetric ||
        soundMetrics.ashaScreeningStatus === 'Refer')) ||
    hearingScore.handicapLevel !== 'None' ||
    hearingScore.hasOtologicRedFlags;

  const isCognitiveVulnerable =
    hasAnyCognitiveData &&
    (cognitiveMetrics.miniCog.isPositiveScreen ||
      cognitiveMetrics.globalCognitiveTierEn === 'Elevated Impairment Risk' ||
      (cognitiveMetrics.globalCognitiveIndex !== null &&
        cognitiveMetrics.globalCognitiveIndex < 55));

  if (isHearingImpaired && isCognitiveVulnerable) {
    return {
      riskTier: 'Dual Sensory-Cognitive High Risk',
      riskTierEn: 'Tier 4: Dual Sensory-Cognitive High Risk',
      riskTierKo: '4단계: 청각-인지 복합 고위험군 (최우선 중재 대상)',
      riskColor: 'rose',
      clinicalActionPlanEn: [
        'Priority comprehensive diagnostic Pure-Tone Audiometry & ENT otologic examination.',
        'Formal neurocognitive workup (MoCA, MMSE, or Neuropsychological battery) in a quiet setting with hearing amplification.',
        'Immediate trial of prescription hearing amplification to mitigate listening fatigue and auditory cortical atrophy.',
        'Multidisciplinary consultation (Audiologist + Neurologist / Geriatrician).',
      ],
      clinicalActionPlanKo: [
        '이비인후과 정밀 순음청력검사(PTA) 및 이과 전문 진료 최우선 실시',
        '보청기 등 청각 보조기기 착용 상태에서 전문 신경인지평가(MoCA/신경과) 시행',
        '청각 박탈에 따른 대뇌 인지 피로 완화를 위한 보청기 적합 평가 진행',
        '청각·인지 통합 다학제 진료 및 3개월 내 추적 검진 예약',
      ],
      lancetCommissionInsightEn:
        'The Lancet Commission on Dementia (2024) identifies hearing loss as the single largest modifiable midlife/late-life risk factor for cognitive decline (responsible for ~7-8% of global dementia). Concurrent hearing and cognitive deficits compound neural degradation; early amplification significantly protects cognitive reserve.',
      lancetCommissionInsightKo:
        '란셋 치매 위원회(The Lancet Commission, 2024)에 따르면 난청은 치매 발병의 가장 큰 교정 가능 위험 인자(전 세계 치매의 약 7~8% 차지)입니다. 청각과 인지 기능이 동시에 저하된 경우 인지 감퇴 속도가 가속화되므로, 조기 보청기 중재가 뇌 인지 예비능 보존에 매우 중요합니다.',
    };
  }

  if (isHearingImpaired && !isCognitiveVulnerable) {
    return {
      riskTier: 'Isolated Auditory Risk',
      riskTierEn: 'Tier 2: Isolated Auditory Impairment Risk',
      riskTierKo: '2단계: 청각 단독 위험군 (인지기능 정상/미검출)',
      riskColor: 'amber',
      clinicalActionPlanEn: [
        'Schedule diagnostic Pure Tone Audiometry and Speech-in-Noise assessment with an Audiologist/ENT.',
        'Evaluate hearing aid candidacy to prevent long-term sensory deprivation and listening fatigue.',
        hasAnyCognitiveData
          ? 'Re-screen cognitive health annually to verify cognitive reserve preservation.'
          : 'Complete the neurocognitive screening tasks to establish a baseline cognitive profile.',
      ],
      clinicalActionPlanKo: [
        '이비인후과 전문의 청력검사 및 소음하 어음인지도 정밀 평가',
        '청각 박탈 및 사회적 고립 방지를 위한 맞춤형 보청기 상담',
        hasAnyCognitiveData
          ? '인지기능 양호 유지를 위한 1년 단위 정기 추적 검진'
          : '기저 인지기능 확인을 위해 신경인지 선별 과제를 추가로 완료해 주세요.',
      ],
      lancetCommissionInsightEn: hasAnyCognitiveData
        ? 'Cognitive faculties are currently well-preserved, but untreated auditory deficits increase cognitive load over time. Addressing hearing impairment early prevents future cognitive decline.'
        : 'Auditory screening flags were detected while cognitive screening has not yet been completed. Untreated hearing deficits increase long-term cognitive load; complete cognitive screening and consult an ENT/Audiologist.',
      lancetCommissionInsightKo: hasAnyCognitiveData
        ? '현재 인지 기능은 정상 유지되고 있으나, 미치료 난청은 장기적으로 뇌 인지 부하를 가중시킵니다. 조기 청각 케어가 향후 인지 감퇴를 선제적으로 예방합니다.'
        : '청각 선별 지표에서 주의 소견이 감지되었으며 인지 선별검사는 아직 실시되지 않았습니다. 조기 청력 관리 및 인지 기저치 확인을 권장합니다.',
    };
  }

  if (!isHearingImpaired && isCognitiveVulnerable) {
    return {
      riskTier: 'Isolated Cognitive Risk',
      riskTierEn: 'Tier 3: Isolated Cognitive Screening Vulnerability',
      riskTierKo: '3단계: 인지 단독 취약군',
      riskColor: 'indigo',
      clinicalActionPlanEn: [
        'Refer to a memory clinic or neurologist for formal cognitive assessment (e.g., Clinical MoCA).',
        hasAnyHearingData
          ? 'Verify lifestyle, sleep hygiene, nutritional, and cardiovascular risk factors.'
          : 'Complete pure-tone hearing screening to rule out peripheral auditory confounding.',
        'Schedule repeat cognitive screening in 3 to 6 months.',
      ],
      clinicalActionPlanKo: [
        '기억력 클리닉 또는 신경과 전문의 정밀 인지기능 검사(MoCA 등) 의뢰',
        hasAnyHearingData
          ? '수면, 심혈관계 및 대사 질환 등 가역적 인지저하 요인 점검'
          : '말초 청력 저하에 의한 영향을 배제하기 위해 순음 청각 선별검사를 완료해 주세요.',
        '3~6개월 후 추적 선별검사 실시',
      ],
      lancetCommissionInsightEn: hasAnyHearingData
        ? 'Auditory acuity is intact, indicating cognitive screening flags are not confounded by peripheral hearing loss. Dedicated neurocognitive investigation is recommended.'
        : 'Cognitive screening flags were observed, though hearing screening was not completed. Complete hearing screening to rule out auditory confounding and consider formal neurocognitive evaluation.',
      lancetCommissionInsightKo: hasAnyHearingData
        ? '청력은 정상이므로 인지 검사 결과가 청취 곤란에 의한 오차가 아님이 확인되었습니다. 순수 신경인지 기능에 대한 정밀 진단이 권장됩니다.'
        : '인지 선별 지표에서 주의 소견이 관찰되었으나 청각 선별검사는 아직 완료되지 않았습니다. 청각 선별 완료 및 전문 인지 평가를 권장합니다.',
    };
  }

  if (!hasAnyHearingData || !hasAnyCognitiveData) {
    return {
      riskTier: 'Partial Screen',
      riskTierEn: 'Partial Screening: Low Risk on Completed Tasks',
      riskTierKo: '부분 선별 완료: 실시 항목 내 정상 범위',
      riskColor: 'slate',
      clinicalActionPlanEn: [
        !soundMetrics.isTested
          ? 'Complete Pure-Tone Sound Screening to evaluate frequency-specific hearing thresholds.'
          : 'Maintain healthy auditory hygiene (limit recreational noise exposure > 85 dB).',
        !hasAnyCognitiveData
          ? 'Complete Mini-Cog & Pattern Reasoning tasks to establish a neurocognitive baseline.'
          : 'Engage in continuous physical, social, and mentally stimulating activities.',
        'Routine annual screening re-evaluation recommended once all modules are completed.',
      ],
      clinicalActionPlanKo: [
        !soundMetrics.isTested
          ? '주파수별 청각 반응 확인을 위해 순음 소리 인지 선별검사를 완료해 주세요.'
          : '일상적 청각 보호 (85 dB 이상 과도한 이어폰/소음 노출 제한)',
        !hasAnyCognitiveData
          ? '신경인지 기저치 확인을 위해 Mini-Cog 및 패턴 추론 과제를 완료해 주세요.'
          : '규칙적인 신체 운동 및 두뇌 활성화 활동 유지',
        '전체 선별 모듈 완료 후 1년 주기 정기 재검사를 권장합니다.',
      ],
      lancetCommissionInsightEn:
        'Completed screening items fall within expected normal parameters, while remaining uncompleted modules have not yet been evaluated. Complete all hearing and cognitive tasks for full dual-risk stratification.',
      lancetCommissionInsightKo:
        '현재까지 완료된 선별 항목은 정상 범주에 해당하며, 미실시된 영역은 아직 평가되지 않았습니다. 전체 청각·인지 과제를 완료하면 정밀 복합 위험도 계층화가 제공됩니다.',
    };
  }

  return {
    riskTier: 'Low Risk',
    riskTierEn: 'Tier 1: Low Overall Sensory & Cognitive Risk',
    riskTierKo: '1단계: 정상 웰니스 / 저위험군 (양호)',
    riskColor: 'emerald',
    clinicalActionPlanEn: [
      'Maintain healthy auditory hygiene (limit recreational noise exposure > 85 dB).',
      'Engage in continuous physical, social, and mentally stimulating activities.',
      'Routine annual screening re-evaluation recommended.',
    ],
    clinicalActionPlanKo: [
      '일상적 청각 보호 (85 dB 이상 과도한 이어폰/소음 노출 제한)',
      '규칙적인 신체 운동 및 두뇌 활성화 활동 유지',
      '1년 주기 정기 선별검사 권장',
    ],
    lancetCommissionInsightEn:
      'All auditory thresholds, handicap scores, and cognitive screening metrics fall within age-expected normal parameters.',
    lancetCommissionInsightKo:
      '청각 역치, 문진 지표 및 인지 선별검사 결과가 모두 연령대별 정상 범주에 부합합니다.',
  };
}

/**
 * Main Assessment Summary Calculator
 * Consolidates all clinical metrics into a unified, enterprise-grade screening encounter report.
 */
export function calculateAssessmentSummary(
  ageGroup: AgeGroup,
  questionnaireAnswers: Record<number, string>,
  soundResults: SoundScreeningResult[],
  clockResult: CognitiveClockResult | null,
  memoryScore?: number,
  _patternCorrect?: boolean,
  patternResult?: CognitivePatternResult | null,
  memoryResult?: CognitiveMemoryResult | null,
  language: Language = 'en'
): AssessmentSummary {
  const isKo = language === 'ko';

  // 1. Calculate Hearing Questionnaire
  const hearingQuestionnaire = calculateHearingQuestionnaireScore(ageGroup, questionnaireAnswers);

  // 2. Calculate Pure-Tone Sound Metrics
  const soundScreening = calculateSoundScreeningMetrics(soundResults);

  // 3. Calculate Cognitive Metrics
  const cognitive = calculateCognitiveMetrics(clockResult, memoryResult, patternResult, memoryScore);

  // 4. Calculate Integrated Dual Sensory-Cognitive Risk
  const dualRisk = calculateDualSensoryCognitiveRisk(hearingQuestionnaire, soundScreening, cognitive);

  // Calculate composite indices (0 to 100) only from completed metrics
  const ptaDeduction =
    soundScreening.betterEarPta4 !== null
      ? Math.min(60, Math.max(0, soundScreening.betterEarPta4 - 15) * 1.5)
      : 0;
  const questionnaireDeduction = hearingQuestionnaire.hasResponses
    ? (hearingQuestionnaire.percentageScore / 100) * 30
    : 0;
  const asymmetryDeduction = soundScreening.isAsymmetric ? 10 : 0;
  const hearingCareIndex =
    soundScreening.isTested || hearingQuestionnaire.hasResponses
      ? Math.max(
          0,
          Math.min(100, Math.round(100 - ptaDeduction - questionnaireDeduction - asymmetryDeduction))
        )
      : 0;

  // Cognitive Health Index: From composite GCI (0 when untested)
  const cognitiveHealthIndex = cognitive.globalCognitiveIndex ?? 0;

  // Audio Wellness Level: 1 to 5 scale
  let audioWellnessLevel = 5;
  if (!soundScreening.isTested && !hearingQuestionnaire.hasResponses) audioWellnessLevel = 0;
  else if (hearingCareIndex < 40) audioWellnessLevel = 1;
  else if (hearingCareIndex < 60) audioWellnessLevel = 2;
  else if (hearingCareIndex < 75) audioWellnessLevel = 3;
  else if (hearingCareIndex < 90) audioWellnessLevel = 4;

  const hearingRiskFlags = [...hearingQuestionnaire.otologicRedFlags];
  if (soundScreening.isAsymmetric && soundScreening.asymmetryDb !== null) {
    hearingRiskFlags.push(
      isKo
        ? `양측 순음역치 비대칭 (좌우 차이: ${soundScreening.asymmetryDb} dB)`
        : `Interaural Pure Tone Asymmetry (${soundScreening.asymmetryDb} dB difference)`
    );
  }
  if (soundScreening.whoGrade !== null && soundScreening.whoGrade >= 2) {
    hearingRiskFlags.push(
      isKo
        ? `WHO 순음청력 2등급 이상 (${soundScreening.whoClassificationKo})`
        : `WHO Hearing Loss Grade ${soundScreening.whoGrade} (${soundScreening.whoClassificationEn})`
    );
  }

  const recommendations = isKo ? dualRisk.clinicalActionPlanKo : dualRisk.clinicalActionPlanEn;

  return {
    // Backwards-compatible legacy fields
    audioWellnessLevel,
    hearingDiscomfortLabel: isKo
      ? hearingQuestionnaire.handicapLabelKo
      : hearingQuestionnaire.handicapLabelEn,
    hearingCareIndex,
    cognitiveHealthIndex,
    questionnaireScoreRatio: hearingQuestionnaire.percentageScore,
    questionnaireTotalAnswered: Object.keys(questionnaireAnswers).length,
    hearingRiskFlags,
    cognitiveStatus: isKo ? cognitive.globalCognitiveTierKo : cognitive.globalCognitiveTierEn,
    recommendations,
    disclaimer: isKo
      ? '본 선별검사 결과는 전문 의료진의 확정 진단을 대신할 수 없으며, 국제 임상 선별 표준(WHO 2021, ASHA, Borson Mini-Cog)에 기반한 건강 참고 데이터입니다.'
      : 'This screening encounter records clinical reference metrics based on international screening standards (WHO 2021, ASHA, Borson Mini-Cog) and is not a definitive medical diagnosis.',
    soundResponseCount: soundResults.filter((result) => result.isCompleted).length,
    clockReviewRecorded: Boolean(clockResult?.reviewedManually),

    // Enterprise scoring structures
    hearingQuestionnaire,
    soundScreening,
    cognitive,
    dualRisk,
  };
}
