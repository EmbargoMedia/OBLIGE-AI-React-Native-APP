import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { deviceHealthNames, type DeviceHealthDay } from '@/features/wellness/constants/deviceHealth';
import { useWellnessDashboard } from '@/features/wellness/hooks/useWellnessDashboard';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { healthTime } from '@/features/wellness/services/deviceHealthDataService';
import { formatSleep } from '@/features/wellness/services/wellnessService';
import { scoreSourceLabel } from '@/features/wellness/services/wellnessScoreService';
import { Button, IconButton, InfoState, type IconName } from '@/shared/ui/Controls';
import { WellnessScreen } from '@/core/shell/components/WellnessScreen';
import { WellnessDashboardHero } from '@/features/wellness/components/WellnessDashboardHero';
import { WellnessJournalPanel } from '@/features/wellness/components/WellnessJournalPanel';
import { WellnessReportShareSheet } from '@/features/wellness/components/WellnessReportShareSheet';
interface MetricCardProps { icon: IconName; title: string; value: string; detail: string; image: 'hearing' | 'cognition' | 'activity' | 'sleep'; onPress?: () => void; wide?: boolean; }
const MetricCard = memo(function MetricCard({ icon, title, value, detail, image, onPress, wide = false }: MetricCardProps) {
  const content = <WellnessJournalPanel compact image={image}><View style={s.between}><View style={[s.row, s.flex]}><Feather name={icon} size={18} color={theme.colors.scoreAccent}/><Text style={[s.section, s.flex]}>{title}</Text></View>{onPress ? <Feather name="arrow-up-right" size={18} color={theme.colors.scoreAccent}/> : null}</View><Text style={styles.metricValue}>{value}</Text><Text numberOfLines={2} style={styles.metricDetail}>{detail}</Text></WellnessJournalPanel>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${value}. ${detail}. 개별 검사 결과 보기`} onPress={onPress} style={({ pressed }) => [styles.metric, wide ? styles.wideMetric : null, pressed ? s.pressed : null]}>{content}</Pressable> : <View accessible accessibilityLabel={`${title}, ${value}. ${detail}`} style={[styles.metric, wide ? styles.wideMetric : null]}>{content}</View>;
});
interface DailyHealthCardProps { item: DeviceHealthDay; }
const DailyHealthCard = memo(function DailyHealthCard({ item }: DailyHealthCardProps) {
  return <WellnessJournalPanel compact><View style={s.between}><View style={s.flex}><Text style={s.kicker}>{deviceHealthNames[item.source]}</Text><Text style={s.section}>{item.record_date}</Text></View><Feather name="smartphone" size={22} color={theme.colors.scoreAccent}/></View><View style={styles.dailyValues}><View style={styles.dailyValue}><Text style={s.body}>걸음 수</Text><Text style={s.smallValue}>{item.steps === null ? '—' : item.steps.toLocaleString('ko-KR')}</Text></View><View style={styles.dailyValue}><Text style={s.body}>{item.sleep_basis === 'session' ? '수면 세션 길이' : '수면시간'}</Text><Text style={s.smallValue}>{formatSleep(item.sleep_minutes)}</Text></View></View>{item.sleep_started_at ? <Text style={s.body}>수면 기록 {healthTime(item.sleep_started_at)} → {healthTime(item.sleep_ended_at)} · 종료 날짜 기준</Text> : null}</WellnessJournalPanel>;
});
interface WellnessDashboardScreenProps {}
export function WellnessDashboardScreen(_props: WellnessDashboardScreenProps) {
  const view = useWellnessDashboard(); const health = view.deviceHealth; const { width } = useAppViewport();
  const steps = health.today?.steps;
  const stepGoal = Math.max(100, view.wellness.preferences.step_goal || 8000);
  const progress = steps === null || steps === undefined ? null : Math.min(100, Math.round(steps / stepGoal * 100));
  const provider = health.snapshot ? deviceHealthNames[health.snapshot.source] : health.availability?.source ? deviceHealthNames[health.availability.source] : '건강 앱';
  const records = useMemo(() => health.days.filter(day => day.steps !== null || day.sleep_minutes !== null), [health.snapshot]);
  const renderDaily = useCallback(({ item }: { item: DeviceHealthDay }) => <DailyHealthCard item={item}/>, []);
  const hearing = view.hearing; const cognition = view.cognition;
  return <WellnessScreen><FlatList style={s.list} data={records} keyExtractor={item => item.id} renderItem={renderDaily} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} refreshing={health.busy} onRefresh={view.refresh}
    ListHeaderComponent={<View style={s.stack}>
      <WellnessDashboardHero score={view.score.value} status={view.statusText}/>
      <Button secondary label="웰니스 리포트 공유 · 카카오·네이버·WhatsApp·WeChat" icon="share-2" disabled={view.shareBusy} onPress={view.openReportShare}/>
      <View style={styles.sectionHeading}><Text style={s.kicker}>01 / YOUR PERSONAL RESULTS</Text><Text accessibilityRole="header" style={s.section}>나의 검사와 생활 기록</Text><Text style={s.body}>청력·인지 점수는 따로, 걸음·수면은 생활 기록으로</Text></View>
      <View style={[styles.metrics, width >= 600 ? styles.twoColumns : null]}>
        <MetricCard image="hearing" wide={width >= 600} icon="headphones" title="청력 응답 점수" value={view.score.hearing === null ? hearing?.participant === 'infant' ? '보호자 관찰' : '결과 대기' : `${Math.round(view.score.hearing)} / 100`} detail={hearing ? `들림 응답 ${hearing.heardCount ?? '—'} / ${hearing.soundCount ?? '—'}항목\n문진 불편 ${hearing.difficultyCount ?? '—'} / ${hearing.difficultyTotal ?? '—'}개 · 별도 기록\n${scoreSourceLabel(hearing.source)}\n청력역치·임상 건강점수 아님` : '청력테스트 완료 후 이번 결과가 바로 반영됩니다. 저장하지 않아도 확인할 수 있습니다.'} onPress={view.openHearing}/>
        <MetricCard image="cognition" wide={width >= 600} icon="cpu" title="인지 활동 점수" value={view.score.cognition === null ? '결과 대기' : `${Math.round(view.score.cognition)} / 100`} detail={cognition ? `단어 회상 ${cognition.recall ?? '—'} / 3\n패턴 ${cognition.pattern ?? '—'} / ${cognition.patternTotal ?? '—'} · 시각 기억 ${cognition.visual ?? '—'} / ${cognition.visualTotal ?? '—'}\n시계 점수 제외 · 표준 Mini-Cog 미산정\n${scoreSourceLabel(cognition.source)}${(cognition.interruptions ?? 0) > 0 ? `\n검사 중 앱 이탈 ${cognition.interruptions}회` : ''}` : '시계·단어 회상·패턴·시각 기억을 완료해 보세요. 각 보조 지표는 따로 표시합니다.'} onPress={view.openCognition}/>
        <MetricCard image="activity" wide={width >= 600} icon="activity" title="활동량" value={steps === null || steps === undefined ? health.enabled ? '미수신' : '연결 대기' : `${steps.toLocaleString('ko-KR')}걸음`} detail={`${provider} · 오늘 누적 걸음 수\n통합 점수에는 포함하지 않습니다.`}/>
        <MetricCard image="sleep" wide={width >= 600} icon="moon" title={health.today?.sleep_basis === 'session' ? '수면 세션' : '수면'} value={formatSleep(health.today?.sleep_minutes)} detail={`${provider} · 오늘 종료한 가장 긴 수면 기록\n${health.today?.sleep_basis === 'session' ? '단계 정보 없음 · 실제 수면시간이 아닌 세션 길이' : '수면 데이터가 없으면 표시하지 않습니다.'}`}/>
      </View>
      <WellnessJournalPanel compact><Text style={s.kicker}>TODAY'S MOVEMENT</Text><View style={s.between}><Text style={[s.section, s.flex]}>오늘의 목표 걸음 수</Text><View style={s.row}><IconButton icon={health.enabled ? 'refresh-cw' : 'link'} label={health.enabled ? '기기 생활 기록 새로고침' : '걸음·수면 읽기 연결'} disabled={health.busy} onPress={health.enabled ? view.refreshHealth : view.connectHealth}/>{health.enabled ? <IconButton icon="x" label="기기 생활 기록 연결 해제" disabled={health.busy} onPress={health.disconnect}/> : null}</View></View><Text style={s.smallValue}>{steps === null || steps === undefined ? '—' : steps.toLocaleString('ko-KR')} / {stepGoal.toLocaleString('ko-KR')}</Text><View accessibilityRole="progressbar" accessibilityValue={progress === null ? { text: '기기 걸음 기록 없음' } : { min: 0, max: 100, now: progress }} style={styles.track}><View style={[styles.fill, { width: `${progress ?? 0}%` }]}/></View><Text style={s.body}>걸음 수는 기기 기록, 목표는 앱의 기준 목표입니다.</Text>{health.error ? <InfoState error title={health.error}/> : null}{health.snapshot?.warnings.length ? <Text accessibilityRole="alert" style={s.error}>{health.snapshot.warnings.join('\n')}</Text> : null}<View style={styles.goalTimes}><View style={styles.goalTime}><Text style={s.body}>수면 기록 시작</Text><Text style={s.smallValue}>{healthTime(health.today?.sleep_started_at)}</Text></View><View style={styles.goalTime}><Text style={s.body}>수면 기록 종료</Text><Text style={s.smallValue}>{healthTime(health.today?.sleep_ended_at)}</Text></View></View></WellnessJournalPanel>
      <View style={styles.sectionHeading}><Text style={s.kicker}>02 / YOUR WELLNESS ARCHIVE</Text><Text accessibilityRole="header" style={s.section}>나의 기록 돌아보기</Text></View>
      <WellnessJournalPanel compact><Text style={s.kicker}>LAST 7 DAYS / HEALTH APP RECORDS</Text><Text style={s.section}>최근 7일 건강 앱 통계</Text><View style={styles.dailyValues}><View style={styles.dailyValue}><Text style={s.body}>평균 걸음 수</Text><Text style={s.smallValue}>{health.stats.averageSteps === null ? '—' : `${health.stats.averageSteps.toLocaleString('ko-KR')}걸음`}</Text><Text style={s.body}>{health.stats.stepDays}일 수신 · 오늘 누적 제외</Text></View><View style={styles.dailyValue}><Text style={s.body}>평균 수면 기록</Text><Text style={s.smallValue}>{formatSleep(health.stats.averageSleep)}</Text><Text style={s.body}>{health.stats.sleepDays}일 수신</Text></View></View><Text style={s.body}>수신한 날짜만 계산합니다. 수면 단계가 없는 삼성 기록은 세션 길이로 포함하며, 건강 앱의 표시·동기화 시점에 따라 차이가 있을 수 있습니다.</Text></WellnessJournalPanel>
      <View style={s.between}><Text style={s.section}>기기 기록 · 최근 7일</Text><Text style={s.body}>{records.length}일 수신</Text></View>
    </View>}
    ListEmptyComponent={<InfoState loading={health.busy} title={health.busy ? '건강 앱 기록을 읽는 중' : '아직 수신한 기기 기록이 없습니다'} description={health.enabled ? '건강 앱에 기록과 읽기 권한이 있는지 확인해 주세요.' : '목표 걸음 수 옆 연결 아이콘에서 기기 기록을 읽을 수 있습니다.'}/>}/>
    <WellnessReportShareSheet visible={view.reportShareOpen} busy={view.shareBusy} onClose={view.closeReportShare} onShare={platform => void view.shareReport(platform)}/>
  </WellnessScreen>;
}
const styles = StyleSheet.create({
  metrics: { gap: theme.spacing.md }, twoColumns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  metric: { width: '100%', minWidth: 0 }, wideMetric: { width: '46%', flexGrow: 1 },
  metricValue: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: theme.spacing.xl, fontWeight: '600', includeFontPadding: false },
  metricDetail: { color: theme.colors.hearingSubtle, fontSize: theme.type.body, lineHeight: theme.spacing.lg, includeFontPadding: false },
  sectionHeading: { paddingTop: theme.spacing.md, gap: theme.spacing.sm },
  goalTimes: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.scoreBorder, paddingTop: theme.spacing.md },
  goalTime: { flexGrow: 1, gap: theme.spacing.xs },
  dailyValues: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.lg }, dailyValue: { minWidth: 0, flexGrow: 1, gap: theme.spacing.xs },
  track: { height: theme.spacing.sm, backgroundColor: theme.colors.hearingBorder, borderRadius: theme.radii.pill, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.scoreAccent },
});
