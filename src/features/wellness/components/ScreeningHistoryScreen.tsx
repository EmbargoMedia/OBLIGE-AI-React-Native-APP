import React, { memo, useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { cognitionSetupNotice, wellnessScoreNotice } from '@/features/wellness/constants/wellness';
import { hearingDisclaimer } from '@/features/hearing/constants/hearingTest';
import { useScreeningHistory } from '@/features/wellness/hooks/useScreeningHistory';
import { useScreeningDetails } from '@/features/wellness/hooks/useScreeningDetails';
import { recordCompletion, heardPercentage, type ScreeningKind, type ScreeningRecord } from '@/features/wellness/services/wellnessService';
import { WellnessScreen } from '@/core/shell/components/WellnessScreen';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { CognitionResultSummary } from '@/features/cognition/components/CognitionResultSummary';
import { Button, IconButton, InfoState } from '@/shared/ui/Controls';
interface HistoryCardProps { record: ScreeningRecord; expanded: boolean; busy: boolean; onToggle: () => void; onDelete: () => void; }
const HistoryCard = memo(function HistoryCard({ record, expanded, busy, onToggle, onDelete }: HistoryCardProps) {
  const rows = useScreeningDetails(record); const heard = heardPercentage(record);
  return <View style={s.card}><View style={s.between}><Text style={[s.section, s.flex]}>{new Date(record.completed_at).toLocaleString('ko-KR')}</Text><IconButton icon="trash-2" label="이 검사 기록 삭제" color={theme.colors.error} disabled={busy} onPress={onDelete}/></View><Text style={s.kicker}>{record.screening_kind === 'hearing' ? 'HEARING JOURNAL' : 'COGNITION JOURNAL'}</Text>
    {record.screening_kind === 'hearing' ? <><Text style={s.smallValue}>{recordCompletion(record) ?? '—'} / 100 · 기록 점수</Text><Text style={s.body}>문진·소리 기록 완료 {record.completed_count}/{record.expected_count} · 건강 점수 아님</Text><Text style={s.body}>소리 들림 {heard === null ? '해당 없음 · 보호자 관찰' : `${heard}% (${record.heard_count}/${record.sound_completed_count})`}</Text><Text style={s.body}>문진 불편 {record.difficulty_count === null ? '해당 없음' : `${record.difficulty_count}/${record.difficulty_question_count}개`}</Text><Text style={s.body}>PTA-4 · 귀별 난청 등급 · 임상 KHHIE 점수 미산정</Text></> : <><Text style={s.smallValue}>단어 회상 {record.recall_count ?? '—'} / 3</Text><Text style={s.body}>패턴 {record.pattern_correct_count ?? '—'} / {record.pattern_question_count ?? '—'} · 별도 보조 지표</Text><Text style={s.body}>시각적 지연 기억 {typeof record.record_data.visual_correct_count === 'number' ? record.record_data.visual_correct_count : '—'} / 3 · 별도 보조 기록</Text><Text style={s.body}>CDT 전문가 검토 전 · 표준 Mini-Cog 미산정</Text></>}
    <Button secondary label={expanded ? '상세 응답 접기' : '상세 응답 · 인사이트 보기'} icon={expanded ? 'chevron-up' : 'chevron-down'} onPress={onToggle}/>
    {expanded ? <FlatList data={rows} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.stack} renderItem={({ item }) => <View style={styles.detail}><Text style={s.section}>{item.label}</Text><Text selectable style={s.body}>{item.value}</Text></View>}/> : null}
  </View>;
});
interface ScreeningHistoryScreenProps { kind: ScreeningKind; }
export function ScreeningHistoryScreen({ kind }: ScreeningHistoryScreenProps) {
  const view = useScreeningHistory(kind); const w = view.wellness; const hearing = kind === 'hearing';
  const renderRecord = useCallback(({ item }: { item: ScreeningRecord }) => <HistoryCard record={item} expanded={view.selected === item.id} busy={w.busy || w.loading} onToggle={() => view.toggle(item.id)} onDelete={() => view.remove(item)}/>, [view, w.busy, w.loading]);
  return <WellnessScreen><FlatList style={s.list} data={w.connected ? view.items : []} renderItem={renderRecord} keyExtractor={item => item.id} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} refreshing={w.loading && w.connected} onRefresh={() => void w.reload()}
    ListHeaderComponent={<View style={s.stack}><HearingImagePanel image={hearing ? 'sound' : 'insight'} hero><Text style={s.kicker}>{hearing ? 'YOUR LISTENING JOURNAL' : 'YOUR COGNITION JOURNAL'}</Text><Text style={s.title}>{hearing ? '나의 청력 기록' : '나의 인지 기록'}</Text><Text style={s.body}>{hearing ? '문진 · 소리 · 귀별 응답, 따로 확인하는 수치' : '단어 회상 · 시계 그리기 · 패턴, 서로 다른 지표'}</Text></HearingImagePanel><View style={s.card}><Text style={s.body}>{hearing ? hearingDisclaimer : cognitionSetupNotice}</Text>{hearing ? <Text style={s.body}>{wellnessScoreNotice}</Text> : null}</View>
      {hearing ? <Button label="새 청력테스트 시작" icon="headphones" onPress={view.startHearing}/> : <><Button label="인지 활동 시작 · 시계와 기억" icon="cpu" onPress={view.startCognition}/>{view.temporaryCognition ? <View style={s.card}><CognitionResultSummary result={view.temporaryCognition}/><Button secondary label="임시 결과 · 시계 그림 확인" onPress={view.openCognitionResult}/></View> : null}<View style={s.card}><Text style={s.section}>합산하지 않는 개별 인지 기록</Text><Text style={s.body}>단어 회상 0~3개 · 패턴 0~4개 · 시각 기억 0~3개를 따로 확인합니다. 시계 그리기는 전문가 검토 대기이며 Mini-Cog 합계와 인지 위험도는 발급하지 않습니다.</Text></View></>}
      {hearing ? <Button secondary label="나의 행복건강 대시보드" icon="activity" onPress={view.openDashboard}/> : null}
      {!w.connected && !w.loading ? <View style={s.card}><Text style={s.body}>검사 기록 UI는 로그인 없이 둘러볼 수 있습니다. 실제 비공개 기록은 회원 로그인 후 본인이 직접 저장한 기록만 표시됩니다.</Text><Button secondary label="계정 기록 연결 · 선택 사항" onPress={() => view.openMembership('개인 검사 기록')}/></View> : null}
      {w.error ? <InfoState error title={w.error} onRetry={() => void w.reload()}/> : null}
      {w.notice ? <Text accessibilityLiveRegion="polite" style={s.success}>{w.notice}</Text> : null}
      {w.connected ? <Text style={s.section}>저장된 기록 {w.counts[kind]}개 · 최근 50개 표시</Text> : null}
    </View>}
    ListEmptyComponent={w.connected ? <InfoState loading={w.loading} title={w.loading ? '비공개 검사 기록을 불러오는 중' : '아직 저장한 검사 기록이 없습니다'} description={hearing ? '테스트 완료 후 결과 화면의 기록 저장 버튼을 눌러 주세요. 자동 저장하지 않습니다.' : '인지 활동 완료 후 별도 동의와 저장 버튼으로 기록을 보관할 수 있습니다. 시계 그림은 임시로만 유지됩니다.'}/> : null}/></WellnessScreen>;
}
const styles = StyleSheet.create({ detail: { gap: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.hearingBorder, paddingTop: theme.spacing.md } });
