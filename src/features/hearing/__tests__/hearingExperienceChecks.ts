import { hearingFrequencies, hearingLevels, type Ear, type HearingResult, type ToneResponse } from '@/features/hearing/constants/hearingTest';
import { hearingStageRoutes, hearingRecordScoreNotice, hearingWhoNotice } from '@/features/hearing/constants/hearingExperience';
import { theme } from '@/shared/theme/theme';
import { createHearingProfile, createHearingDevices, getHearingQuestions, getHearingQuestionOptions } from '@/features/hearing/services/hearingTestService';
import { getHearingInsights } from '@/features/hearing/services/hearingInsightService';
// Pure regression checks only. Fixtures are test data, never app records or clinical validation.
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runHearingExperienceChecks(): boolean {
  const ears: Ear[] = ['right', 'left'];
  const tones: ToneResponse[] = ears.flatMap(ear => hearingFrequencies.map(frequency => ({ ear, frequency, level: 40, heard: true })));
  const result: HearingResult = {
    completedAt: '2026-11-17T00:00:00Z', profile: { ...createHearingProfile(), participant: 'adult' },
    devices: createHearingDevices(), consents: { purpose: true, minimum: true, research: false },
    answers: Object.fromEntries(getHearingQuestions('adult').map(question => [question.id, getHearingQuestionOptions('adult', question)[0]])), tones,
  };
  const complete = getHearingInsights(result);
  check(complete.recordScore === 100 && complete.recorded === 55 && complete.total === 55, 'The record score must count 41 questionnaire answers and 14 sound items.');
  const unheard = getHearingInsights({ ...result, tones: ears.flatMap(ear => hearingFrequencies.flatMap(frequency => hearingLevels.map(level => ({ ear, frequency, level, heard: false })))) });
  check(unheard.recordScore === 100 && unheard.insights.some(item => item.detail.includes('0/14')), 'Complete unhearing responses still receive a complete RECORD score, never a healthy-hearing score.');
  check(!('riskGrade' in complete) && !('whoGrade' in complete) && !('hearingScore' in complete), 'Descriptive insights must not fabricate a WHO grade or personal clinical score.');
  const partial = getHearingInsights({ ...result, answers: { ...result.answers, 'adult-1': 'invalid' } });
  check(partial.recordScore === 98 && partial.recorded === 54, 'Invalid or missing responses must not count as recorded answers.');
  const duplicate = getHearingInsights({ ...result, tones: [...tones, ...tones] });
  check(duplicate.recorded === 55 && duplicate.recordScore === 100, 'Duplicate tone records must not inflate the score.');
  const infant: HearingResult = { ...result, profile: { ...result.profile, participant: 'infant' }, answers: Object.fromEntries(getHearingQuestions('infant').map(question => [question.id, '예'])), tones: [], infantSounds: hearingFrequencies.map(frequency => ({ frequency, reaction: 'uncertain' as const })) };
  const observation = getHearingInsights(infant);
  check(observation.recordScore === 100 && observation.total === 12, 'Five infant questions and seven uncertain actual observations are complete records.');
  check(observation.insights.some(item => item.id === 'observation' && item.detail.includes('판단 어려움 7개')), 'Infant observations must retain uncertainty without creating ear or risk scores.');
  check(hearingRecordScoreNotice.includes('WHO') && hearingRecordScoreNotice.includes('정상 청력'), 'Visible score copy must explicitly separate completion from clinical classification.');
  check(hearingWhoNotice.includes('산출할 수 없습니다') && hearingWhoNotice.includes('WHO가 승인한 검사가 아닙니다'), 'WHO references must not imply endorsement or validated app scoring.');
  check(hearingStageRoutes.profile === '/hearing-profile' && hearingStageRoutes.devices === '/hearing-devices' && hearingStageRoutes.survey === '/hearing-questionnaire', 'Profile, device questions and questionnaire must have distinct routes.');
  check(theme.colors.hearingAccent === theme.colors.white && theme.colors.hearingCanvas === theme.colors.heroMid && theme.colors.hearingSurface === theme.colors.panelStart && theme.colors.hearingSelected === theme.colors.heroEnd, 'White typography and Oblige black-purple brand surfaces must be preserved.');
  check(complete.insights.some(item => item.id === 'survey' && item.detail.includes('문진 41/41')), 'Insights must include actual questionnaire records without inventing clinical scores.');
  check(unheard.insights.some(item => item.id === 'listening' && item.detail.includes('4단계 모두 미들림: 오른쪽 귀 500 Hz')), 'Frequency-specific unhearing responses must remain descriptive, not diagnostic.');
  return true;
}
