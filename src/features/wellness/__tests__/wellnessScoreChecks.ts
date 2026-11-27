import { cognitionProtocol, type CognitionResult, type CognitionSymbol, type PatternQuestion } from '@/features/cognition/constants/cognition';
import { hearingFrequencies, hearingLevels, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { happinessScoreNotice, happinessScoreWeights } from '@/features/wellness/constants/wellnessScore';
import { createHearingDevices, createHearingProfile, getHearingQuestionOptions, getHearingQuestions } from '@/features/hearing/services/hearingTestService';
import { buildHearingSnapshot, type ScreeningRecord } from '@/features/wellness/services/wellnessService';
import { buildCognitionSnapshot } from '@/features/cognition/services/cognitionService';
import { calculateHappinessScore, cognitionScoreEvidence, hearingScoreEvidence, latestScoreRecord } from '@/features/wellness/services/wellnessScoreService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
function hearingFixture(heardItems: number): HearingResult {
  const pairs = (['right', 'left'] as const).flatMap(ear => hearingFrequencies.map(frequency => ({ ear, frequency })));
  return { completedAt: '2026-11-18T12:00:00.000Z', profile: { ...createHearingProfile(), participant: 'adult' }, consents: { purpose: true, minimum: true, research: false }, devices: createHearingDevices(),
    answers: Object.fromEntries(getHearingQuestions('adult').map(question => [question.id, getHearingQuestionOptions('adult', question)[0]])),
    tones: pairs.flatMap((pair, index) => index < heardItems ? [{ ...pair, level: 40, heard: true }] : hearingLevels.map(level => ({ ...pair, level, heard: false }))) };
}
function cognitionFixture(correct: boolean): CognitionResult {
  const questions: PatternQuestion[] = [
    { id: 'one', title: '', prompt: '', sequence: ['circle'], options: ['square', 'circle'], correct: 'square', explanation: '' },
    { id: 'two', title: '', prompt: '', sequence: ['triangle'], options: ['diamond', 'circle'], correct: 'diamond', explanation: '' },
    { id: 'three', title: '', prompt: '', sequence: ['star'], options: ['triangle', 'star'], correct: 'triangle', explanation: '' },
    { id: 'four', title: '', prompt: '', sequence: ['hexagon'], options: ['hexagon', 'circle'], correct: 'hexagon', explanation: '' },
  ];
  const visualTargets: CognitionSymbol[] = ['circle', 'square', 'star'];
  return { key: '018e5d70-363f-4dc9-8b47-83e9a49d6df0', completedAt: '2026-11-18T12:10:00.000Z', startedAt: '2026-11-18T12:05:00.000Z', protocol: cognitionProtocol,
    words: ['사과', '기차', '연필'], recallAnswers: correct ? ['사과', '기차', '연필'] : ['', '', ''], recallCorrect: [correct, correct, correct], recallCount: correct ? 3 : 0,
    patternQuestions: questions, patternAnswers: questions.map(question => correct ? question.correct : question.options.find(option => option !== question.correct)!), patternCorrect: correct ? 4 : 0,
    visualTargets, visualAnswers: correct ? visualTargets : ['triangle', 'diamond', 'hexagon'], visualCorrect: correct ? 3 : 0,
    clockStrokes: [], clockCompleted: false, clockTimedOut: true, clockSeconds: 180, interruptions: 0 };
}
function savedHearing(result: HearingResult): ScreeningRecord {
  return { ...buildHearingSnapshot(result, '00000000-0000-4000-8000-000000000001'), id: 'hearing-fixture', user_id: 'fixture', recall_count: null, pattern_correct_count: null, pattern_question_count: null, clock_review_status: 'not_reviewed' };
}
function savedCognition(result: CognitionResult): ScreeningRecord {
  return { ...buildCognitionSnapshot(result), id: 'cognition-fixture', user_id: 'fixture', heard_count: null, sound_completed_count: null, difficulty_count: null, difficulty_question_count: null, clock_review_status: 'not_reviewed' };
}
// Manually callable checks; no UI fixtures, permissions, persistence or backend requests.
export function runWellnessScoreChecks(): boolean {
  const fullHearing = hearingFixture(14); const fullCognition = cognitionFixture(true);
  const before = JSON.stringify([fullHearing, fullCognition]);
  const h = hearingScoreEvidence(fullHearing); const c = cognitionScoreEvidence(fullCognition);
  const full = calculateHappinessScore(h, c);
  check(full.state === 'ready' && full.value === 100 && full.hearing === 100 && full.cognition === 100, 'Complete actual responses form the transparent product index, not a diagnosis.');
  check(JSON.stringify([fullHearing, fullCognition]) === before, 'Scoring must not mutate result records.');
  check(happinessScoreWeights.hearing + happinessScoreWeights.cognition === 1, 'Group weights sum to one.');
  check(happinessScoreNotice.includes('정상') && happinessScoreNotice.includes('Mini-Cog'), 'The score must explicitly disclaim clinical and standard Mini-Cog meaning.');
  const zero = calculateHappinessScore(hearingScoreEvidence(hearingFixture(0)), cognitionScoreEvidence(cognitionFixture(false)));
  check(zero.value === 0 && zero.hearing === 0 && zero.cognition === 0, 'Actual zero is preserved; completion must not become 100 positive-response points.');
  check(calculateHappinessScore(hearingScoreEvidence(hearingFixture(0)), c).value === 50, 'A single component cannot silently replace the other component.');
  check(calculateHappinessScore(null, null).value === null && calculateHappinessScore(h, null).value === null && calculateHappinessScore(null, c).value === null, 'Missing results remain unknown instead of fabricated zero or 100.');
  const partial = calculateHappinessScore(hearingScoreEvidence({ ...fullHearing, tones: fullHearing.tones.slice(0, 13) }), c);
  check(partial.value === null && partial.state === 'incomplete', 'All fourteen sound items must be completed.');
  const missingSurvey = calculateHappinessScore(hearingScoreEvidence({ ...fullHearing, answers: {} }), c);
  check(missingSurvey.value === null, 'The hearing questionnaire must also be submitted even though it is not numerically graded.');
  check(calculateHappinessScore(h, cognitionScoreEvidence({ ...fullCognition, patternAnswers: [null, null, null, null] })).value === null, 'Unanswered cognitive tasks cannot be substituted with zero.');
  check(calculateHappinessScore(h, cognitionScoreEvidence({ ...fullCognition, visualAnswers: ['circle', 'circle', 'circle'] })).value === null, 'Duplicate visual choices are invalid submissions.');
  check(calculateHappinessScore(h, cognitionScoreEvidence({ ...fullCognition, recallCount: 0, patternCorrect: 0, visualCorrect: 0 })).value === 100, 'Live correctness is recalculated from responses rather than trusting cached aggregate fields.');
  check(calculateHappinessScore(h, cognitionScoreEvidence({ ...fullCognition, clockCompleted: true, clockTimedOut: false })).value === full.value, 'Unreviewed CDT never contributes invented clock points.');
  const infant = hearingScoreEvidence({ ...fullHearing, profile: { ...fullHearing.profile, participant: 'infant' } });
  check(calculateHappinessScore(infant, c).state === 'infant' && calculateHappinessScore(infant, c).value === null, 'Do not combine infant observation with caregiver cognition.');
  const savedH = savedHearing(fullHearing); const savedC = savedCognition(fullCognition);
  check(calculateHappinessScore(hearingScoreEvidence(null, savedH), cognitionScoreEvidence(null, savedC)).value === full.value, 'Saved and live evidence must use the same formula.');
  check(calculateHappinessScore(hearingScoreEvidence(null, { ...savedH, heard_count: 15 }), c).value === null, 'Out-of-range counts cannot inflate the score.');
  check(calculateHappinessScore(h, cognitionScoreEvidence(null, { ...savedC, recall_count: -1 })).value === null, 'Negative counts are rejected rather than clamped.');
  check(calculateHappinessScore(h, cognitionScoreEvidence(null, { ...savedC, record_data: { ...savedC.record_data, visual_correct_count: null } })).value === null, 'Older records without visual recall evidence are not backfilled.');
  check(calculateHappinessScore(h, cognitionScoreEvidence(null, { ...savedC, protocol_version: 'unknown' })).value === null, 'Unknown protocols are not assumed comparable.');
  const mixed = cognitionScoreEvidence({ ...fullCognition, recallAnswers: ['사과', '', ''], visualAnswers: ['circle', 'diamond', 'hexagon'] });
  const rounded = calculateHappinessScore(hearingScoreEvidence(hearingFixture(13)), mixed);
  check(rounded.value === Math.round((13 / 14 * 100) * 0.5 + ((1 / 3 + 4 / 4 + 1 / 3) / 3 * 100) * 0.5), 'Round only after combining unrounded component scores.');
  const olderH = { ...savedH, id: 'older', completed_at: '2026-11-17T12:00:00.000Z' };
  const invalidDate = { ...savedH, id: 'invalid', completed_at: 'invalid-date' };
  check(latestScoreRecord([savedC, olderH, invalidDate, savedH], 'hearing')?.id === savedH.id, 'Choose newest records by kind, independently of input order.');
  check(hearingScoreEvidence(fullHearing, olderH)?.source === 'temporary', 'Newer live results are available without login or saving.');
  check(hearingScoreEvidence({ ...fullHearing, completedAt: '2026-11-16T12:00:00.000Z' }, savedH)?.source === 'saved', 'Newer saved results take precedence over stale live results.');
  check(hearingScoreEvidence(null) === null && cognitionScoreEvidence(null) === null, 'Empty providers cannot generate example results.');
  check(!('mini_cog_score' in full) && !('risk' in full) && !('health_grade' in full), 'No clinical labels, disease grades, or standard Mini-Cog score are issued.');
  return true;
}
