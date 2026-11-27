import { hearingFrequencies, hearingLevels, type Ear, type HearingResult, type ParticipantType, type ToneResponse } from '@/features/hearing/constants/hearingTest';
import { createHearingDevices, createHearingProfile, getHearingQuestions, getHearingQuestionOptions, getToneRecordLabel } from '@/features/hearing/services/hearingTestService';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';
import { evaluateHearingRecord } from '@/features/hearing/services/hearingEvaluationService';
import { runHearingInfantSoundChecks } from '@/features/hearing/__tests__/hearingInfantSoundChecks';
import { runHearingScoreDesignChecks } from '@/features/hearing/__tests__/hearingScoreDesignChecks';
import { runHearingExperienceChecks } from '@/features/hearing/__tests__/hearingExperienceChecks';
import { runHearingToneSweepChecks } from '@/features/hearing/__tests__/hearingToneSweepChecks';
import { runHearingClinicalReferenceChecks } from '@/features/hearing/__tests__/hearingClinicalReferenceChecks';
import { runHearingSummaryReportChecks } from '@/features/hearing/__tests__/hearingSummaryReportChecks';

// Explicitly callable pure regression checks, not production data or clinical validation.
// No real audio, personal data, browser, React or backend dependencies.
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
function fixture(participant: ParticipantType, tones: ToneResponse[]): HearingResult {
  return {
    completedAt: '2026-11-17T00:00:00Z', profile: { ...createHearingProfile(), participant },
    devices: createHearingDevices(), consents: { purpose: true, minimum: true, research: false },
    answers: Object.fromEntries(getHearingQuestions(participant).map(question => [question.id, getHearingQuestionOptions(participant, question)[0]])),
    tones,
  };
}
function tonesAt(firstHeard: number | null): ToneResponse[] {
  const ears: Ear[] = ['right', 'left'];
  return ears.flatMap(ear => hearingFrequencies.flatMap(frequency => hearingLevels
    .filter(level => firstHeard === null || level <= firstHeard)
    .map(level => ({ ear, frequency, level, heard: level === firstHeard }))));
}
export function runHearingRecordMetricChecks(): boolean {
  runHearingInfantSoundChecks();
  runHearingScoreDesignChecks();
  runHearingExperienceChecks();
  runHearingToneSweepChecks();
  runHearingClinicalReferenceChecks();
  runHearingSummaryReportChecks();
  const low = fixture('adult', tonesAt(40));
  const lowMetrics = getHearingRecordMetrics(low);
  check(lowMetrics.combined.count === 55 && lowMetrics.combined.total === 55 && lowMetrics.combined.percentage === 100, 'Adult completion must count 41 questions plus 14 sound items, not raw playback attempts.');
  check(lowMetrics.heard?.percentage === 100 && lowMetrics.heard.total === 14, 'Heard response proportion must use completed ear-frequency items.');
  check(lowMetrics.ears.length === 2 && lowMetrics.ears.every(ear => ear.count === 7 && ear.total === 7), 'Ear response proportions must remain separate.');
  check(!('hearingScore' in lowMetrics) && !('riskGrade' in lowMetrics), 'Adding UX display bands must not invent a personal hearing score or clinical risk grade.');
  check(lowMetrics.status.includes('청력 판정 없음'), 'Completed responses must not be classified as clinically normal.');
  const lowRow = getHearingEarSummaries(low.tones)[0].records[0];
  check(lowRow.firstHeardLevel === 40 && lowRow.responseStatus === '40단계 들림 응답', 'The status must describe recorded playback responses.');
  check(lowRow.stages.slice(1).every(stage => stage.status === 'notTested'), 'Unplayed later stages must remain unperformed.');

  const allUnheard = getHearingRecordMetrics(fixture('adult', tonesAt(null)));
  check(allUnheard.combined.percentage === 100 && allUnheard.sound.percentage === 100 && allUnheard.heard?.percentage === 0, 'Completion and heard response proportion must remain distinct when every response is unhearing.');
  check(allUnheard.reasons.some(reason => reason.includes('14개')) && allUnheard.followUp.includes('전문기관'), 'Actual unhearing responses must produce explicit follow-up guidance, not an invented risk grade.');
  const higher = getHearingRecordMetrics(fixture('teen', tonesAt(60)));
  check(higher.combined.total === 27 && higher.heard?.percentage === 100 && higher.status.includes('추가 확인'), 'Later heard responses may receive verification guidance without becoming calibrated thresholds.');

  const empty = evaluateHearingRecord(fixture('adult', []));
  check(!empty.hasSound && empty.metrics.sound.count === 0 && empty.metrics.heard?.percentage === null, 'Missing sounds must not produce a fabricated zero hearing score or imply completed sound testing.');
  check(!empty.summary.includes('보호자'), 'Adult questionnaire-only records must retain the adult context.');
  const partial = getHearingRecordMetrics(fixture('adult', [{ ear: 'right', frequency: 500, level: 40, heard: false }]));
  check(partial.sound.count === 0 && partial.heard?.percentage === null, 'An incomplete four-stage sequence must not count as a completed unhearing item.');
  const duplicate = getHearingRecordMetrics({ ...low, tones: [...low.tones, ...low.tones] });
  check(duplicate.combined.count === lowMetrics.combined.count && duplicate.heard?.count === 14, 'Duplicate stages must not inflate completed or heard counts.');
  const outOfOrder: ToneResponse[] = [{ ear: 'right', frequency: 500, level: 70, heard: true }, { ear: 'right', frequency: 500, level: 40, heard: true }];
  check(getHearingEarSummaries(outOfOrder)[0].records[0].firstHeardLevel === 40 && getToneRecordLabel(outOfOrder, 'right', 500).startsWith('40'), 'Screen and report must consistently use the first supported heard stage regardless of array order.');
  const unsupported = getHearingRecordMetrics(fixture('adult', [{ ear: 'right', frequency: 250, level: 40, heard: true }]));
  check(unsupported.sound.count === 0, 'Unsupported 250Hz playback must not generate a measured response.');

  const infant = fixture('infant', []);
  infant.infantSounds = hearingFrequencies.map(frequency => ({ frequency, reaction: 'uncertain' as const }));
  const infantMetrics = getHearingRecordMetrics(infant);
  check(infantMetrics.combined.total === 12 && infantMetrics.combined.percentage === 100 && infantMetrics.uncertain === 7, 'Five questions and seven uncertain caregiver observations are actual complete records.');
  check(infantMetrics.heard === null && infantMetrics.ears.length === 0 && infantMetrics.observed === 0, 'Infant observations must not become a heard response proportion, ear threshold or cognitive score.');
  const changedAnswers = { ...low, answers: { ...low.answers, 'adult-1': '항상 그렇다', 'adult-24': '해당 없음 · 보청기 착용 경험 없음' } };
  const changed = getHearingRecordMetrics(changedAnswers);
  check(changed.combined.percentage === 100 && changed.reasons.some(reason => reason.includes('1개 문항')), 'Survey content may inform descriptive advice but must not change completion percentage into a health score.');
  check(getHearingRecordMetrics({ ...low, answers: { ...low.answers, 'adult-1': 'invalid' } }).survey.count === 40, 'Invalid responses must not count as completed questionnaire items.');
  check(changed.difficultyCount === 1 && changed.difficultyQuestionTotal === 18, 'Only the explicit adult listening-difficulty subset is counted; device experience must not inflate it.');
  check(allUnheard.notHeardCount === 14 && allUnheard.laterStageCount === 0, 'Unhearing and later-stage listening counts must be distinct.');
  return true;
}
