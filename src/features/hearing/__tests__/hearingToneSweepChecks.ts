import { hearingFrequencies, hearingLevels, toneAmplitudes, type Ear, type ToneResponse } from '@/features/hearing/constants/hearingTest';
import { getToneCursor } from '@/features/hearing/services/hearingTestService';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
// Pure sequencing checks: no audio playback or fabricated participant records.
export function runHearingToneSweepChecks(): boolean {
  check(hearingFrequencies.join('/') === '500/1000/2000/3000/4000/5000/8000', 'Preserve the seven calibrated frequency test items (14 ear-frequency items total).');
  check(hearingLevels.join('/') === '40/50/60/70' && toneAmplitudes.length === hearingLevels.length && toneAmplitudes.every((v, i) => v > 0 && v < 1 && (i === 0 || v > toneAmplitudes[i - 1])), 'Preserve four strictly ascending playback stages.');
  const first = getToneCursor([]);
  check(first?.ear === 'right' && first.frequency === 500 && first.level === 40 && first.completed === 0, 'Start at right 500Hz, stage 40.');
  const missed: ToneResponse[] = [{ ear: 'right', frequency: 500, level: 40, heard: false }];
  const next = getToneCursor(missed);
  check(next?.frequency === 1000 && next.level === 40 && next.completed === 0, 'An unhearing response advances the frequency, not the same-frequency stage.');
  const heardNext = getToneCursor([{ ...missed[0], heard: true }]);
  check(heardNext?.frequency === 1000 && heardNext.completed === 1, 'A hearing response completes one item and advances immediately.');
  const ears: Ear[] = ['right', 'left'];
  const firstRound: ToneResponse[] = ears.flatMap(ear => hearingFrequencies.map(frequency => ({ ear, frequency, level: 40, heard: !(ear === 'right' && frequency === 500) })));
  const retry = getToneCursor(firstRound);
  check(retry?.ear === 'right' && retry.frequency === 500 && retry.level === 50 && retry.completed === 13, 'Only unresolved items return in the next round; completed counts must include all other frequencies.');
  check(getToneCursor([...firstRound, { ear: 'right', frequency: 500, level: 50, heard: true }]) === null, 'All actual responses complete the test without testing later unneeded stages.');
  check(getHearingEarSummaries([...firstRound, { ear: 'right', frequency: 500, level: 50, heard: true }])[0].records[0].stages[2].status === 'notTested', 'Skipped stages stay unperformed.');
  const allMissed: ToneResponse[] = [];
  let previousLevel = 40;
  let cursor = getToneCursor(allMissed);
  while (cursor && allMissed.length < 57) {
    check(cursor.level >= previousLevel, 'Stage sweeps must not descend.');
    check(!allMissed.some(item => item.ear === cursor?.ear && item.frequency === cursor?.frequency && item.level === cursor?.level), 'No completed playback stage may repeat.');
    previousLevel = cursor.level;
    allMissed.push({ ear: cursor.ear, frequency: cursor.frequency, level: cursor.level, heard: false });
    cursor = getToneCursor(allMissed);
  }
  check(allMissed.length === 56 && cursor === null, 'Four stages times fourteen ear-frequency items must terminate at 56 actual responses.');
  hearingLevels.forEach((level, index) => check(allMissed.slice(index * 14, (index + 1) * 14).every(item => item.level === level), 'Each stage must sweep all fourteen unresolved items before escalating.'));
  check(getHearingEarSummaries(allMissed).every(ear => ear.completed === 7 && ear.notHeard === 7), 'All unhearing records complete, but do not become calibrated hearing thresholds.');
  check(getToneCursor([...firstRound, ...firstRound])?.level === 50, 'Duplicate responses must not skip unresolved stages.');
  return true;
}
