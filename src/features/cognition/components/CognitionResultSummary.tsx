import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import type { CognitionResult } from '@/features/cognition/constants/cognition';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface CognitionResultSummaryProps { result: CognitionResult; temporary?: boolean; }
export const CognitionResultSummary = memo(function CognitionResultSummary({ result, temporary = true }: CognitionResultSummaryProps) {
  return <View style={s.stack}><Text style={s.kicker}>{temporary ? 'TEMPORARY COGNITIVE ACTIVITY / 임시 기록' : 'COGNITIVE ACTIVITY RECORD'}</Text><Text style={s.body}>{new Date(result.completedAt).toLocaleString('ko-KR')}</Text><View style={styles.stats}>
    <View style={styles.stat}><Feather name="message-circle" size={20} color={theme.colors.scoreAccent}/><Text style={s.body}>단어 지연 회상</Text><Text style={s.smallValue}>{result.recallCount} / 3</Text></View>
    <View style={styles.stat}><Feather name="grid" size={20} color={theme.colors.scoreAccent}/><Text style={s.body}>패턴 매칭</Text><Text style={s.smallValue}>{result.patternCorrect} / 4</Text></View>
    <View style={styles.stat}><Feather name="eye" size={20} color={theme.colors.scoreAccent}/><Text style={s.body}>시각적 지연 기억</Text><Text style={s.smallValue}>{result.visualCorrect} / 3</Text></View>
    <View style={styles.stat}><Feather name="clock" size={20} color={theme.colors.scoreAccent}/><Text style={s.body}>시계 그리기</Text><Text style={styles.status}>{result.clockCompleted ? '검토 대기' : '미완료'}</Text></View>
  </View><Text style={s.body}>Mini-Cog 합계 미산정 · 패턴·시각 기억은 별도 보조 기록</Text><MedicalWellnessDisclaimer compact/>{result.interruptions ? <Text style={s.error}>앱 이탈 {result.interruptions}회 · 시행 중 방해 가능성이 있어 해석에 유의하세요.</Text> : null}</View>;
});
const styles = StyleSheet.create({ stats: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }, stat: { width: '47%', flexGrow: 1, padding: theme.spacing.cardInset, gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.hearingSurface }, status: { fontSize: theme.type.section, lineHeight: 28, color: theme.colors.scoreAccent, fontWeight: '600', includeFontPadding: false } });
