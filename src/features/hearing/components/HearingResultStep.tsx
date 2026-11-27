import React, { memo } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import { hearingRecordScoreNotice } from '@/features/hearing/constants/hearingExperience';
import { useHearingResult } from '@/features/hearing/hooks/useHearingResult';
import { HearingButton, HearingProgress } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { hearingClinicalPendingNotice } from '@/features/hearing/constants/hearingClinicalReference';
import { HearingRecordSaveCard } from '@/features/hearing/components/HearingRecordSaveCard';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface HearingResultStepProps { result: HearingResult; busy: boolean; onDetails: () => void; onDelivery: () => void; onReset: () => void; }
export const HearingResultStep = memo(function HearingResultStep({ result, busy, onDetails, onDelivery, onReset }: HearingResultStepProps) {
  const view = useHearingResult(result);
  return <View style={s.stack}>
    <HearingImagePanel image="result" hero><Text style={s.kicker}>06 / 06 · YOUR LISTENING JOURNAL</Text><Text accessibilityRole="header" style={s.title}>{result.profile.name}님의 듣는 기록</Text><Text style={s.caption}>{view.participantLabel} · {view.completedAt}</Text></HearingImagePanel>
    <MedicalWellnessDisclaimer/>
    <HearingImagePanel image="result"><Text style={s.kicker}>QUESTIONNAIRE + SOUND RECORD</Text><Text style={s.section}>문진 + 소리 통합 기록 점수</Text><View style={styles.scoreRow}><Text accessibilityLabel={`기록 점수 ${view.recordScore === null ? '미산정' : `${view.recordScore}점`}. 청력 건강 점수가 아닙니다.`} style={styles.score}>{view.recordScore ?? '—'}</Text><Text style={s.caption}>/ 100점</Text></View><HearingProgress label="문진과 소리, 함께 기록한 항목" current={view.recorded} total={view.total}/><Text style={s.caption}>{hearingRecordScoreNotice}</Text>
      {!view.isInfant ? <View style={styles.evidence}><View style={s.flex}><Text style={s.kicker}>소리 들림 응답 비율</Text><Text style={s.section}>{view.metrics.heard?.percentage === null || view.metrics.heard?.percentage === undefined ? '미산정' : `${view.metrics.heard.percentage}%`}</Text><Text style={s.caption}>{view.metrics.heard?.count ?? 0}/{view.metrics.sound.count}개 완료 항목</Text></View><View style={s.flex}><Text style={s.kicker}>문진의 듣기·대화 불편</Text><Text style={s.section}>{view.metrics.difficultyCount}개 응답</Text><Text style={s.caption}>관련 {view.metrics.difficultyQuestionTotal}문항 · 임상 점수 아님</Text></View></View> : null}
    </HearingImagePanel>
    {!view.isInfant ? <View style={s.card}><Text style={s.section}>청력 상태 · 교정 검증 대기</Text><Text style={s.caption}>{hearingClinicalPendingNotice}</Text></View> : null}
    <View style={s.stack}><Text accessibilityRole="header" style={s.title}>나의 기록 인사이트</Text><FlatList data={view.insights} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item, index }) => <HearingImagePanel image={index === 0 ? 'question' : index === 1 ? 'sound' : 'insight'}><Text style={s.kicker}>INSIGHT {String(index + 1).padStart(2, '0')}</Text><Text style={s.section}>{item.title}</Text><Text style={s.body}>{item.detail}</Text></HearingImagePanel>}/></View>
    <View style={s.hero}><Text style={s.section}>다음으로 권하는 관리</Text><Text style={s.body}>{view.followUp}</Text></View>
    <HearingRecordSaveCard result={result}/>
    <HearingButton label="결과 보관 · 가족과 공유" icon="share-2" disabled={busy} onPress={onDelivery}/>
    <HearingButton secondary label="상세 기록 · 성인 청력 참고표" icon="file-text" disabled={busy} onPress={onDetails}/>
    <HearingButton secondary label="임시 기록 삭제 · 다시 시작" icon="refresh-cw" disabled={busy} onPress={onReset}/>
  </View>;
});
const styles = StyleSheet.create({
  evidence: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md, paddingTop: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.hearingBorder },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.sm },
  score: { color: theme.colors.hearingText, fontFamily: Platform.OS === 'android' ? theme.fonts.androidSerif : theme.fonts.serif, fontSize: theme.type.soundTimer, lineHeight: 80, fontWeight: '600', includeFontPadding: false },
});
