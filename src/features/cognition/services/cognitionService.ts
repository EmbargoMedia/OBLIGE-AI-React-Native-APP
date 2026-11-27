import * as Crypto from 'expo-crypto';
import { cognitionProtocol, cognitionSymbols, type CognitionResult, type CognitionSession, type CognitionSymbol, type PatternQuestion } from '@/features/cognition/constants/cognition';
import { requireStorageConsent, type ScreeningRecord } from '@/features/wellness/services/wellnessService';
const wordSets = [['사과', '기차', '연필'], ['나무', '구두', '바다'], ['우산', '호랑이', '접시']];
const patternBank: PatternQuestion[] = [
  { id: 'alternating', title: '반복되는 규칙', prompt: '마지막 빈칸에 들어갈 도형을 선택하세요.', sequence: ['circle', 'square', 'circle', 'square', 'circle'], options: ['triangle', 'square', 'diamond', 'circle'], correct: 'square', explanation: '원과 정사각형이 번갈아 나옵니다.' },
  { id: 'cycle', title: '세 도형의 순서', prompt: '같은 순서가 반복됩니다. 다음 도형은 무엇일까요?', sequence: ['triangle', 'circle', 'diamond', 'triangle', 'circle'], options: ['square', 'triangle', 'circle', 'diamond'], correct: 'diamond', explanation: '삼각형 → 원 → 마름모 순서가 반복됩니다.' },
  { id: 'pairs', title: '짝으로 이어지는 도형', prompt: '도형의 묶음을 살펴보고 빈칸을 완성하세요.', sequence: ['star', 'star', 'square', 'square', 'triangle'], options: ['circle', 'diamond', 'triangle', 'star'], correct: 'triangle', explanation: '같은 도형이 두 번씩 이어집니다.' },
  { id: 'mirror', title: '대칭으로 완성하기', prompt: '가운데를 기준으로 좌우가 같은 순서를 완성하세요.', sequence: ['hexagon', 'triangle', 'star', 'triangle'], options: ['star', 'hexagon', 'square', 'circle'], correct: 'hexagon', explanation: '육각형 → 삼각형 → 별 → 삼각형 → 육각형으로 대칭입니다.' },
];
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) { const next = Math.floor(Math.random() * (index + 1)); [result[index], result[next]] = [result[next], result[index]]; }
  return result;
}
export function createCognitionSession(): CognitionSession {
  return { key: Crypto.randomUUID(), startedAt: new Date().toISOString(), words: [...wordSets[Math.floor(Math.random() * wordSets.length)]], visualTargets: shuffle(cognitionSymbols).slice(0, 3), patterns: patternBank.map(question => ({ ...question, sequence: [...question.sequence], options: shuffle(question.options) })) };
}
export function scoreWordRecall(targets: string[], answers: string[]) {
  const normalized = answers.map(answer => answer.normalize('NFKC').replace(/\s+/g, '').trim());
  return targets.map(target => normalized.includes(target.normalize('NFKC').replace(/\s+/g, '')));
}
export function scorePatterns(questions: PatternQuestion[], answers: (CognitionSymbol | null)[]): number { return questions.reduce((count, question, index) => count + (question.correct === answers[index] ? 1 : 0), 0); }
export function scoreVisualMemory(targets: CognitionSymbol[], answers: CognitionSymbol[]): number { return targets.filter(target => new Set(answers).has(target)).length; }
export function buildCognitionSnapshot(result: CognitionResult) {
  if (result.protocol !== cognitionProtocol || result.patternAnswers.length !== 4 || result.visualAnswers.length !== 3 || result.recallAnswers.length !== 3) throw new Error('인지 활동을 모두 완료한 뒤 저장해 주세요.');
  const recallCount = scoreWordRecall(result.words, result.recallAnswers).filter(Boolean).length;
  const patternCount = scorePatterns(result.patternQuestions, result.patternAnswers);
  const visualCount = scoreVisualMemory(result.visualTargets, result.visualAnswers);
  return { client_record_key: result.key, screening_kind: 'cognition' as const, completed_at: result.completedAt, protocol_version: cognitionProtocol, record_source: 'user_recorded',
    completed_count: (result.clockCompleted ? 1 : 0) + 3 + 4 + 3, expected_count: 11,
    recall_count: recallCount, pattern_correct_count: patternCount, pattern_question_count: 4, clock_review_status: 'not_reviewed',
    record_data: { nonstandard: true, visual_correct_count: visualCount, visual_question_count: 3, visual_answers: result.visualAnswers,
      pattern_answers: result.patternAnswers, pattern_ids: result.patternQuestions.map(question => question.id), recall_correct: result.recallCorrect,
      clock_completed: result.clockCompleted, clock_timed_out: result.clockTimedOut, clock_seconds: result.clockSeconds, interruptions: result.interruptions,
      clock_drawing_saved: false, mini_cog_score: null } };
}
export async function saveCognitionSnapshot(userId: string, result: CognitionResult): Promise<ScreeningRecord> {
  const payload = buildCognitionSnapshot(result); const client = await requireStorageConsent(userId);
  const { data, error } = await client.from('wellness_screening_records').insert({ user_id: userId, ...payload }).select('*').single();
  if (error) {
    if (error.code !== '23505') throw error;
    const existing = await client.from('wellness_screening_records').select('*').eq('user_id', userId).eq('client_record_key', result.key).single();
    if (existing.error) throw existing.error;
    return existing.data;
  }
  return data;
}
