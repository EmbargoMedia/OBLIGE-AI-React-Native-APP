import { hearingFrequencies, infantQuestions, type HearingResult, type InfantSoundResponse } from '@/features/hearing/constants/hearingTest';
import { getInfantSoundCursor, getInfantSoundRows } from '@/features/hearing/services/hearingInfantSoundService';
import { evaluateHearingRecord } from '@/features/hearing/services/hearingEvaluationService';
import { createHearingProfile, createHearingDevices } from '@/features/hearing/services/hearingTestService';

// Framework-independent regression checks; call explicitly from the project's test harness.
// No browser/audio/React dependencies and no real participant data.
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
export function runHearingInfantSoundChecks() {
  check(getInfantSoundCursor([]) === 500, 'An empty observation record must start at 500 Hz.');
  check(getInfantSoundRows([]).every(item => item.label === '미실시'), 'Empty records must never be auto-filled.');
  const completed: InfantSoundResponse[] = hearingFrequencies.map((frequency, index) => ({ frequency, reaction: index % 3 === 0 ? 'observed' : index % 3 === 1 ? 'not_observed' : 'uncertain' }));
  check(getInfantSoundCursor(completed) === null, 'Seven actual observations must complete the sound step.');
  check(getInfantSoundRows(completed).filter(item => item.completed).length === 7, 'Observed, unobserved and uncertain are valid actual responses.');
  check(getInfantSoundCursor([completed[0], completed[0]]) === 1000, 'Duplicate observations must not complete another frequency.');
  check(getInfantSoundCursor([{ frequency: 500, reaction: 'invalid' as InfantSoundResponse['reaction'] }]) === 500, 'Invalid responses must not qualify as complete.');
  const result: HearingResult = {
    completedAt: '2026-11-17T00:00:00Z', profile: { ...createHearingProfile(''), participant: 'infant' },
    devices: createHearingDevices(), consents: { purpose: true, minimum: true, research: false },
    answers: Object.fromEntries(infantQuestions.map(question => [question.id, '잘 모르겠습니다.'])),
    tones: [], infantSounds: completed,
  };
  const evaluation = evaluateHearingRecord(result);
  check(evaluation.isInfant && evaluation.hasSound, 'Infant results must include the completed observation record.');
  check(evaluation.responseCount === 5 && evaluation.completedTones === 7 && evaluation.soundTotal === 7, 'The combined result must use five questions and seven observations, not fourteen ear tests.');
  check(evaluation.infantSoundRows[2].label === '판단하기 어려워요', 'Uncertainty must remain uncertainty in results.');
  const legacy = evaluateHearingRecord({ ...result, infantSounds: undefined });
  check(!legacy.hasSound && legacy.completedTones === 0 && legacy.infantSoundRows.every(item => !item.completed), 'Legacy questionnaire-only records must remain unperformed, not invented.');
  return true;
}
