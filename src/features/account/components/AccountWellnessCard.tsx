import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useWellnessNavigation } from '@/features/wellness/hooks/useWellnessNavigation';
import { Button } from '@/shared/ui/Controls';
interface AccountWellnessCardProps {}
export const AccountWellnessCard = memo(function AccountWellnessCard(_props: AccountWellnessCardProps) {
  const w = useWellness(); const navigation = useWellnessNavigation();
  return <View style={s.stack}><View style={s.card}><Text style={s.kicker}>MY WELLNESS ACTIVITY</Text><Text style={s.section}>나의 건강 활동</Text><Text style={s.body}>{!w.connected ? '로그인하면 직접 저장한 검사·생활 기록을 관리할 수 있습니다.' : w.loading ? '활동 내역을 불러오는 중…' : `청력 기록 ${w.counts.hearing}건 · 인지 기록 ${w.counts.cognition}건\n생활 기록 ${w.daily.length}일 · 최근 90일`}</Text>{w.error ? <Text accessibilityRole="alert" style={s.error}>{w.error}</Text> : null}<Button secondary label="행복건강 대시보드 · 걸음과 수면" icon="activity" onPress={navigation.openDashboard}/><Button secondary label="청력 기록 · 문진과 소리 결과" icon="headphones" onPress={navigation.openHearing}/><Button secondary label="인지 기록 · 시계·회상·패턴·시각 기억" icon="cpu" onPress={navigation.openCognition}/></View><View style={s.card}><Text style={s.kicker}>YOUR WELLNESS, REFINED.</Text><Text style={s.section}>나를 위한 멤버십</Text><Text style={s.smallValue}>OBLIGE Basic · ₩0 / 월</Text><Text style={s.body}>건강검사와 기본적인 웰빙 경험</Text><View style={s.divider}/><Text style={s.smallValue}>Premium · 출시 예정</Text><Text style={s.body}>₩9,900 / 월 · ₩79,000 / 년</Text><Text style={s.body}>유료 구독·상세 건강점수·알람·이메일 혜택은 준비 중입니다. 오디오북 컬렉션은 위 서재에서 지금 이용할 수 있습니다. 현재 결제 또는 자동 구독은 진행되지 않습니다.</Text><Button secondary label="Basic · Premium 전체 상품 구성" icon="layers" onPress={navigation.openPlans}/></View></View>;
});
