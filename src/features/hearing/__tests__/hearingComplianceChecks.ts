import assert from 'node:assert';
import {
  ENT_WELLNESS_DISCLAIMER_EN,
  ENT_WELLNESS_DISCLAIMER_KO,
} from '@/shared/constants/medicalDisclaimer';
import {
  hearingDisclaimer,
  hearingFrequencies,
  hearingLevels,
  type Ear,
  type HearingResult,
} from '@/features/hearing/constants/hearingTest';
import { hearingSummaryClinicalNotice } from '@/features/hearing/constants/hearingSummaryReport';
import {
  createHearingDevices,
  createHearingProfile,
  getHearingQuestionOptions,
  getHearingQuestions,
} from '@/features/hearing/services/hearingTestService';
import { buildHearingReportHtml, buildHearingShareText } from '@/features/hearing/services/hearingResultService';
import { buildHearingSummaryReportHtml } from '@/features/hearing/services/hearingSummaryReportService';
import { buildHearingEmailPayload } from '@/features/hearing/services/hearingEmailService';

export function runHearingComplianceChecks(): boolean {
  const expected =
    'This assessment is for lifestyle wellness reference only and does not provide clinical ENT diagnosis.';
  assert.strictEqual(ENT_WELLNESS_DISCLAIMER_EN, expected);
  assert(ENT_WELLNESS_DISCLAIMER_KO.includes('생활 건강·웰니스 참고용'));
  assert(ENT_WELLNESS_DISCLAIMER_KO.includes('이비인후과(ENT) 임상 진단을 제공하지 않습니다'));

  assert(hearingDisclaimer.includes(expected));
  assert(hearingDisclaimer.includes(ENT_WELLNESS_DISCLAIMER_KO));
  assert(hearingSummaryClinicalNotice.includes(expected));
  assert(hearingSummaryClinicalNotice.includes(ENT_WELLNESS_DISCLAIMER_KO));

  const ears: Ear[] = ['right', 'left'];
  const sample: HearingResult = {
    completedAt: '2026-11-20T12:00:00Z',
    profile: {
      ...createHearingProfile('member@example.com'),
      participant: 'adult',
      name: 'SampleUser',
      sex: '남성',
      year: '1980',
      month: '01',
      day: '01',
    },
    consents: { purpose: true, minimum: true, research: false },
    devices: createHearingDevices(),
    answers: Object.fromEntries(
      getHearingQuestions('adult').map((q) => [q.id, getHearingQuestionOptions('adult', q)[0]]),
    ),
    tones: ears.flatMap((ear) =>
      hearingFrequencies.map((frequency) => ({ ear, frequency, level: hearingLevels[0], heard: true })),
    ),
  };

  assert(buildHearingReportHtml(sample).includes(expected));
  assert(buildHearingSummaryReportHtml(sample).includes(expected));
  assert(buildHearingShareText(sample).includes(expected));
  assert(
    buildHearingEmailPayload(sample, 'summary', true, 'compliance-check-1').disclaimer.includes(expected),
  );

  return true;
}
