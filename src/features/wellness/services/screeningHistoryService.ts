import type { ScreeningRecord } from '@/features/wellness/services/wellnessService';
import { getHearingQuestions } from '@/features/hearing/services/hearingTestService';
import { infantReactionLabels, type ParticipantType } from '@/features/hearing/constants/hearingTest';
export interface ScreeningDetailRow { id: string; label: string; value: string; }
export function getScreeningDetailRows(record: ScreeningRecord): ScreeningDetailRow[] {
  const data = record.record_data ?? {};
  if (record.screening_kind === 'cognition') return [
    { id: 'recall', label: '단어 지연 회상', value: `${record.recall_count ?? '—'} / 3 · 실제 회상 건수` },
    { id: 'pattern', label: '패턴 매칭 · 별도 보조 지표', value: `${record.pattern_correct_count ?? '—'} / ${record.pattern_question_count ?? '—'}` },
    { id: 'visual', label: '시각적 지연 기억 · 별도 보조 기록', value: typeof data.visual_correct_count === 'number' && typeof data.visual_question_count === 'number' ? `${data.visual_correct_count} / ${data.visual_question_count}` : '미기록' },
    { id: 'clock', label: '시계 그리기(CDT)', value: `${data.clock_completed === true ? '그림 수행 기록' : '미완료 또는 수행 정보 없음'}${data.clock_timed_out === true ? ' · 3분 제한 종료' : ''} · 전문가 검토 전\n시계 그림은 서버에 저장되지 않았습니다. 표준 Mini-Cog 점수 미산정` },
    { id: 'conditions', label: '시행 조건', value: `${record.protocol_version} · 비표준 활동 기록\n앱 이탈 ${typeof data.interruptions === 'number' ? data.interruptions : '미기록'}회 · 진단·위험도 산정 안 함` },
  ];
  const participant = ['infant', 'teen', 'adult'].includes(String(data.participant)) ? data.participant as ParticipantType : '';
  const rows: ScreeningDetailRow[] = [];
  const answers = data.answers && typeof data.answers === 'object' ? data.answers as Record<string, unknown> : {};
  for (const question of getHearingQuestions(participant)) if (typeof answers[question.id] === 'string') rows.push({ id: question.id, label: question.text, value: String(answers[question.id]) });
  if (Array.isArray(data.tones)) data.tones.forEach((value, index) => {
    if (!value || typeof value !== 'object') return;
    if (!['left', 'right'].includes(value.ear) || !Number.isFinite(value.frequency) || !Number.isFinite(value.level) || typeof value.heard !== 'boolean') return;
    rows.push({ id: `tone-${index}`, label: `${value.ear === 'left' ? '왼쪽' : '오른쪽'} ${value.frequency}Hz · 재생 ${value.level}단계`, value: value.heard ? '들려요' : '들을 수 없어요' });
  });
  if (Array.isArray(data.infantSounds)) data.infantSounds.forEach((value, index) => {
    if (!value || typeof value !== 'object' || !Number.isFinite(value.frequency) || !(value.reaction in infantReactionLabels)) return;
    rows.push({ id: `infant-${index}`, label: `보호자 관찰 · ${value.frequency}Hz`, value: infantReactionLabels[value.reaction as keyof typeof infantReactionLabels] });
  });
  if (Array.isArray(data.insights)) data.insights.forEach((value, index) => { if (value && typeof value.title === 'string' && typeof value.detail === 'string') rows.push({ id: `insight-${index}`, label: value.title, value: value.detail }); });
  if (typeof data.followUp === 'string') rows.push({ id: 'follow-up', label: '후속 관리 안내', value: data.followUp });
  return rows;
}
