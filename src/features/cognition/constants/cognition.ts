// Independent, non-validated cognitive activities. Never label this digital adaptation as standard Mini-Cog.
export type CognitionStep = 'intro' | 'words' | 'clock' | 'recall' | 'visualLearn' | 'patterns' | 'visualRecall' | 'result';
export type CognitionSymbol = 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hexagon';
export interface ClockPoint { x: number; y: number; }
export type ClockStroke = ClockPoint[];
export interface PatternQuestion { id: string; title: string; prompt: string; sequence: CognitionSymbol[]; options: CognitionSymbol[]; correct: CognitionSymbol; explanation: string; }
export interface CognitionSession { key: string; words: string[]; visualTargets: CognitionSymbol[]; patterns: PatternQuestion[]; startedAt: string; }
export interface CognitionResult {
  key: string; completedAt: string; startedAt: string; protocol: string; words: string[];
  recallAnswers: string[]; recallCorrect: boolean[]; recallCount: number;
  patternAnswers: (CognitionSymbol | null)[]; patternCorrect: number;
  visualTargets: CognitionSymbol[]; visualAnswers: CognitionSymbol[]; visualCorrect: number;
  clockStrokes: ClockStroke[]; clockCompleted: boolean; clockTimedOut: boolean; clockSeconds: number;
  interruptions: number; patternQuestions: PatternQuestion[];
}
export const cognitionProtocol = 'oblige-cognitive-activities-v1';
export const cognitionNotice = '시계 그리기·단어 회상·패턴·시각 기억을 각각 기록하는 비표준 인지 활동입니다. 디지털 시행의 정확도는 검증되지 않았으며 Mini-Cog 표준 검사·진단·개인 위험도 평가가 아닙니다. 패턴과 시각 기억은 Mini-Cog에 합산하지 않습니다.';
export const cognitionClockCriteria = [
  { title: '숫자 완전성', detail: '1~12가 빠짐없이 한 번씩 있는가' },
  { title: '숫자 배열', detail: '숫자가 시계 방향으로 순서대로 배치되어 있는가' },
  { title: '위치 정확도', detail: '12·3·6·9가 적절한 위치에 있는가' },
  { title: '시간 표현', detail: '두 바늘이 11시 10분을 표시하는가' },
];
export const cognitionSymbolNames: Record<CognitionSymbol, string> = { circle: '원', square: '정사각형', triangle: '삼각형', diamond: '마름모', star: '별', hexagon: '육각형' };
export const cognitionSymbols: CognitionSymbol[] = ['circle', 'square', 'triangle', 'diamond', 'star', 'hexagon'];
export const cognitionClockLimitSeconds = 180;
export const cognitionVisualExposureSeconds = 15;
export const cognitionVisualDelaySeconds = 30;
export const cognitionStorageNotice = '회상 개수·패턴 및 시각 기억 응답·시계 수행 여부만 본인 계정의 비공개 기록에 저장합니다. 시계 그림과 입력한 자유 문장은 서버에 저장하지 않습니다. 결과는 자동 저장되지 않으며 로그아웃·앱 종료 시 임시 결과와 그림은 사라집니다.';
