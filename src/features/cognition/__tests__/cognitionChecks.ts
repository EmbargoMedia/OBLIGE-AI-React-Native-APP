import { cognitionProtocol, type CognitionResult, type PatternQuestion } from '@/features/cognition/constants/cognition';
import { buildCognitionSnapshot, scorePatterns, scoreVisualMemory, scoreWordRecall } from '@/features/cognition/services/cognitionService';
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Explicitly callable checks only: no demo UI values, permission dialogs, or database requests.
export function runCognitionChecks(): boolean {
  const words = ['사과', '기차', '연필'];
  check(scoreWordRecall(words, ['연필', ' 사과 ', '기차']).filter(Boolean).length === 3, 'Recall accepts any order and trims whitespace.');
  check(scoreWordRecall(words, ['사과', '사과', '사과']).filter(Boolean).length === 1, 'Repeated words count once, not three times.');
  check(scoreWordRecall(words, ['', ' ', '']).filter(Boolean).length === 0, 'Blank recall remains zero recalled words.');
  check(scoreWordRecall(words, ['사과나무', '열차', '연']).filter(Boolean).length === 0, 'Do not invent clinical synonym or fuzzy matching.');
  const questions: PatternQuestion[] = [
    { id: 'one', title: 'One', prompt: '', sequence: ['circle', 'square', 'circle'], options: ['square', 'circle'], correct: 'square', explanation: '' },
    { id: 'two', title: 'Two', prompt: '', sequence: ['triangle', 'circle'], options: ['diamond', 'circle'], correct: 'diamond', explanation: '' },
    { id: 'three', title: 'Three', prompt: '', sequence: ['star', 'star'], options: ['triangle', 'star'], correct: 'triangle', explanation: '' },
    { id: 'four', title: 'Four', prompt: '', sequence: ['hexagon', 'triangle', 'star', 'triangle'], options: ['hexagon', 'circle'], correct: 'hexagon', explanation: '' },
  ];
  check(scorePatterns(questions, ['square', 'diamond', 'triangle', 'hexagon']) === 4, 'Four correct patterns return four, separately from recall.');
  check(scorePatterns(questions, [null, null, null, null]) === 0, 'Missing pattern answers do not fabricate success.');
  check(scoreVisualMemory(['circle', 'square', 'star'], ['star', 'circle', 'square']) === 3, 'Visual recognition is unordered.');
  check(scoreVisualMemory(['circle', 'square', 'star'], ['circle', 'circle', 'circle']) === 1, 'Duplicate visual responses cannot inflate recall.');
  const result: CognitionResult = { key: '018e5d70-363f-4dc9-8b47-83e9a49d6df0', completedAt: '2026-11-18T12:00:00.000Z', startedAt: '2026-11-18T11:55:00.000Z', protocol: cognitionProtocol,
    words, recallAnswers: ['사과', '', ''], recallCorrect: [true, false, false], recallCount: 1,
    patternQuestions: questions, patternAnswers: ['square', 'circle', 'star', 'circle'], patternCorrect: 1,
    visualTargets: ['circle', 'square', 'star'], visualAnswers: ['circle', 'diamond', 'hexagon'], visualCorrect: 1,
    clockStrokes: [[{ x: 10, y: 20 }, { x: 30, y: 40 }]], clockCompleted: true, clockTimedOut: false, clockSeconds: 42, interruptions: 0 };
  const snapshot = buildCognitionSnapshot(result);
  check(snapshot.recall_count === 1 && snapshot.pattern_correct_count === 1 && snapshot.record_data.visual_correct_count === 1, 'All activity metrics must remain independent.');
  check(snapshot.record_data.mini_cog_score === null && snapshot.clock_review_status === 'not_reviewed', 'No standard Mini-Cog score without authorized administration and review.');
  check(snapshot.completed_count === 11 && snapshot.expected_count === 11, 'Completion count is task submission count, not health or correctness.');
  const payload = JSON.stringify(snapshot);
  check(!payload.includes('clockStrokes') && !payload.includes('recallAnswers') && !payload.includes('사과') && !payload.includes('base64'), 'No drawing coordinates or free text are persisted.');
  check(snapshot.record_data.clock_drawing_saved === false, 'Saved records must not claim to include drawings.');
  const skipped = buildCognitionSnapshot({ ...result, clockCompleted: false, clockTimedOut: true });
  check(skipped.completed_count === 10 && skipped.record_data.clock_timed_out === true, 'Skipped or expired clock stays incomplete without inventing a clock grade.');
  let rejected = false;
  try { buildCognitionSnapshot({ ...result, patternAnswers: [] }); } catch { rejected = true; }
  check(rejected, 'Incomplete activity payloads cannot be saved.');
  return true;
}
