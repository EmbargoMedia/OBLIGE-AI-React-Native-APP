import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { basicFeatures, premiumFeatures, membershipRolloutNotice } from '@/features/wellness/constants/wellness';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { useWellnessNavigation } from '@/features/wellness/hooks/useWellnessNavigation';
import { WellnessScreen } from '@/core/shell/components/WellnessScreen';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { Button } from '@/shared/ui/Controls';
interface PlanCardProps { premium: boolean; wide?: boolean; }
const PlanCard = memo(function PlanCard({ premium, wide = false }: PlanCardProps) {
  return <View style={[s.card, styles.plan, wide ? styles.widePlan : null, premium ? styles.premium : null]}><Text style={s.kicker}>{premium ? '추천 유료 상품 · 출시 예정' : '기본 상품 구성'}</Text><Text style={s.title}>OBLIGE {premium ? 'Premium' : 'Basic'}</Text><Text style={s.value}>{premium ? '₩9,900' : '₩0'}<Text style={s.body}> / 월</Text></Text>{premium ? <Text style={s.smallValue}>₩79,000 / 년</Text> : null}<Text style={s.body}>{premium ? '무료 기능 전체 포함 + 나만의 깊이 있는 웰니스' : '건강검사와 기본적인 웰빙 경험 제공'}</Text><View style={s.divider}/><FlatList data={premium ? premiumFeatures : basicFeatures} keyExtractor={item => item} scrollEnabled={false} contentContainerStyle={s.stack} renderItem={({ item }) => <View style={s.row}><Feather name="check" size={18} color={theme.colors.scoreAccent}/><Text style={[s.body, s.flex]}>{item}</Text></View>}/><Text style={s.kicker}>상품 구성 안내 · 이용 가능 상태는 하단 참고</Text></View>;
});
interface MembershipPlansScreenProps {}
export function MembershipPlansScreen(_props: MembershipPlansScreenProps) {
  const { width } = useAppViewport(); const navigation = useWellnessNavigation();
  return <WellnessScreen><FlatList style={s.list} data={[]} renderItem={() => null} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} ListHeaderComponent={<View style={s.stack}><HearingImagePanel image="insight" hero><Text style={s.kicker}>OBLIGE MEMBERSHIP</Text><Text style={s.title}>나를 위한 멤버십</Text><Text style={s.body}>건강 기록과 고요한 일상을 위한 상품 구성</Text></HearingImagePanel><View style={s.card}><Text style={s.section}>현재 제공 상태 안내</Text><Text style={s.body}>{membershipRolloutNotice}</Text></View><View style={[s.stack, width >= 600 ? styles.columns : null]}><PlanCard wide={width >= 600} premium={false}/><PlanCard wide={width >= 600} premium/></View><View style={s.card}><Text style={s.section}>현재 바로 사용할 수 있는 기능</Text><Text style={s.body}>청력 문진·소리 테스트 및 비진단 기록, 기존 요약·상세 PDF 저장, 시계 그리기·단어 회상·4개 패턴·시각적 기억의 비표준 인지 활동, Apple 건강·삼성 헬스 연동과 최근 7일 통계, 기본 웰빙 사운드와 커뮤니티, 오디오북 컬렉션·배경 음악과 읽기·PDF 내보내기·내 서재 저장. 표준 Mini-Cog 합계와 인지 위험도는 제공하지 않습니다.</Text><Text style={s.body}>준비 중인 기능을 위해 결제를 요구하거나 이용 중인 기능을 잠그지 않습니다. Premium 가입·자동 갱신은 실행되지 않습니다.</Text><Button secondary label="나의 건강 대시보드 열기" icon="activity" onPress={navigation.openDashboard}/></View></View>}/></WellnessScreen>;
}
const styles = StyleSheet.create({ plan: { width: '100%', minWidth: 0 }, widePlan: { flex: 1, width: '46%' }, premium: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.hearingRaised }, columns: { flexDirection: 'row', alignItems: 'flex-start' } });
