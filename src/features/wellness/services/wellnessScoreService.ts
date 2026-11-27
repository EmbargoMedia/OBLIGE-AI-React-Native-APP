import { cognitionProtocol, type CognitionResult } from '@/features/cognition/constants/cognition';
import { hearingFrequencies, type HearingResult, type ParticipantType } from '@/features/hearing/constants/hearingTest';
import { happinessScoreVersion, happinessScoreWeights } from '@/features/wellness/constants/wellnessScore';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { scorePatterns, scoreVisualMemory, scoreWordRecall } from '@/features/cognition/services/cognitionService';
import type { ScreeningRecord } from '@/features/wellness/services/wellnessService';

export type ScoreSource = 'temporary' | 'saved';
export interface HearingScoreEvidence {
  source: ScoreSource; completedAt: string; participant: ParticipantType | ''; complete: boolean;
  heardCount: number | null; soundCount: number | null; difficultyCount: number | null; difficultyTotal: number | null;
}
export interface CognitionScoreEvidence {
  source: ScoreSource; completedAt: string; complete: boolean; recall: number | null; pattern: number | null;
  patternTotal: number | null; visual: number | null; visualTotal: number | null; interruptions: number | null;
}
export interface HappinessScore {
  value: number | null; hearing: number | null; cognition: number | null;
  state: 'ready' | 'missing' | 'incomplete' | 'infant'; version: string;
}
const soundTotal = hearingFrequencies.length * 2;
function count(value: unknown, total: number): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= total ? value : null;
}
function timestamp(value: string): number { const time = Date.parse(value); return Number.isFinite(time) ? time : -Infinity; }
export function scoreSourceLabel(source: ScoreSource): string { return source === 'temporary' ? '이번 실행 결과 · 자동 저장 안 함' : '비공개 저장 기록'; }
export function scoreResultDate(value: string): string { return timestamp(value) === -Infinity ? '날짜 확인 필요' : new Date(value).toLocaleDateString('ko-KR'); }
export function latestScoreRecord(records: ScreeningRecord[], kind: 'hearing' | 'cognition'): ScreeningRecord | undefined {
  return records.filter(record => record.screening_kind === kind && timestamp(record.completed_at) !== -Infinity)
    .reduce<ScreeningRecord | undefined>((latest, record) => !latest || timestamp(record.completed_at) > timestamp(latest.completed_at) ? record : latest, undefined);
}
export function hearingScoreEvidence(temporary: HearingResult | null, saved?: ScreeningRecord): HearingScoreEvidence | null {
  if (temporary && timestamp(temporary.completedAt) !== -Infinity && (!saved || timestamp(temporary.completedAt) >= timestamp(saved.completed_at))) {
    const metrics = getHearingRecordMetrics(temporary);
    return { source: 'temporary', completedAt: temporary.completedAt, participant: temporary.profile.participant,
      complete: metrics.combined.total > 0 && metrics.combined.count === metrics.combined.total,
      heardCount: metrics.heard?.count ?? null, soundCount: metrics.sound.count,
      difficultyCount: metrics.difficultyQuestionTotal > 0 ? metrics.difficultyCount : null, difficultyTotal: metrics.difficultyQuestionTotal || null };
  }
  if (!saved || saved.screening_kind !== 'hearing') return null;
  const participant = saved.record_data?.participant;
  return { source: 'saved', completedAt: saved.completed_at,
    participant: participant === 'adult' || participant === 'teen' || participant === 'infant' ? participant : '',
    complete: saved.protocol_version === 'oblige-hearing-user-record-v1' && timestamp(saved.completed_at) !== -Infinity
      && Number.isSafeInteger(saved.expected_count) && saved.expected_count > 0 && saved.completed_count === saved.expected_count,
    heardCount: count(saved.heard_count, soundTotal), soundCount: count(saved.sound_completed_count, soundTotal),
    difficultyCount: typeof saved.difficulty_count === 'number' ? saved.difficulty_count : null,
    difficultyTotal: typeof saved.difficulty_question_count === 'number' ? saved.difficulty_question_count : null };
}
export function cognitionScoreEvidence(temporary: CognitionResult | null, saved?: ScreeningRecord): CognitionScoreEvidence | null {
  if (temporary && timestamp(temporary.completedAt) !== -Infinity && (!saved || timestamp(temporary.completedAt) >= timestamp(saved.completed_at))) {
    const complete = temporary.protocol === cognitionProtocol && temporary.words.length === 3 && temporary.recallAnswers.length === 3
      && new Set(temporary.words).size === 3 && temporary.patternQuestions.length === 4 && temporary.patternAnswers.length === 4
      && temporary.patternAnswers.every((answer, index) => answer !== null && temporary.patternQuestions[index].options.includes(answer))
      && temporary.visualTargets.length === 3 && new Set(temporary.visualTargets).size === 3
      && temporary.visualAnswers.length === 3 && new Set(temporary.visualAnswers).size === 3;
    return { source: 'temporary', completedAt: temporary.completedAt, complete,
      recall: count(scoreWordRecall(temporary.words, temporary.recallAnswers).filter(Boolean).length, 3),
      pattern: count(scorePatterns(temporary.patternQuestions, temporary.patternAnswers), 4), patternTotal: 4,
      visual: count(scoreVisualMemory(temporary.visualTargets, temporary.visualAnswers), 3), visualTotal: 3,
      interruptions: count(temporary.interruptions, Number.MAX_SAFE_INTEGER) };
  }
  if (!saved || saved.screening_kind !== 'cognition') return null;
  const data = saved.record_data ?? {};
  const recall = count(saved.recall_count, 3); const pattern = count(saved.pattern_correct_count, 4); const visual = count(data.visual_correct_count, 3);
  return { source: 'saved', completedAt: saved.completed_at,
    complete: saved.protocol_version === cognitionProtocol && timestamp(saved.completed_at) !== -Infinity && saved.expected_count === 11
      && (saved.completed_count === 10 || saved.completed_count === 11) && saved.pattern_question_count === 4 && data.visual_question_count === 3
      && recall !== null && pattern !== null && visual !== null,
    recall, pattern, patternTotal: count(saved.pattern_question_count, 4), visual, visualTotal: count(data.visual_question_count, 3),
    interruptions: count(data.interruptions, Number.MAX_SAFE_INTEGER) };
}
export function calculateHappinessScore(hearing: HearingScoreEvidence | null, cognition: CognitionScoreEvidence | null): HappinessScore {
  const hearingScore = hearing?.complete && (hearing.participant === 'adult' || hearing.participant === 'teen')
    && hearing.soundCount === soundTotal && count(hearing.heardCount, soundTotal) !== null ? hearing.heardCount! / soundTotal * 100 : null;
  const cognitionScore = cognition?.complete && cognition.patternTotal === 4 && cognition.visualTotal === 3
    && count(cognition.recall, 3) !== null && count(cognition.pattern, 4) !== null && count(cognition.visual, 3) !== null
    ? (cognition.recall! / 3 + cognition.pattern! / 4 + cognition.visual! / 3) / 3 * 100 : null;
  const state: HappinessScore['state'] = hearing?.participant === 'infant' ? 'infant' : !hearing || !cognition ? 'missing'
    : hearingScore === null || cognitionScore === null ? 'incomplete' : 'ready';
  return { version: happinessScoreVersion, state, hearing: hearingScore, cognition: cognitionScore,
    value: state === 'ready' ? Math.round(hearingScore! * happinessScoreWeights.hearing + cognitionScore! * happinessScoreWeights.cognition) : null };
}
