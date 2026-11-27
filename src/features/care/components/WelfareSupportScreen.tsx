import React, { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import { benefitCategories, carePageCopy, type WelfareBenefit } from '@/features/care/constants/careLounge';
import { useWelfareSupport } from '@/features/care/hooks/useWelfareSupport';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { Button, Field, InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { CareLoungeHeader } from '@/features/care/components/CareLoungeHeader';
import { WelfareBenefitCard } from '@/features/care/components/WelfareBenefitCard';
interface WelfareSupportScreenProps {}
export function WelfareSupportScreen(_props: WelfareSupportScreenProps) {
  const welfare = useWelfareSupport();
  const categoryLabel = benefitCategories.find(category => category.value === welfare.category)?.label ?? '전체 혜택';
  const renderBenefit = useCallback(({ item }: { item: WelfareBenefit }) => <WelfareBenefitCard benefit={item} expanded={welfare.expandedId === item.id} busy={welfare.openingId === item.id} onToggle={() => welfare.toggleBenefit(item.id)} onOpenSource={() => void welfare.openSource(item)}/>, [welfare.expandedId, welfare.openingId, welfare.toggleBenefit, welfare.openSource]);
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><KeyboardScreen><FlatList style={sharedStyles.scroll} data={welfare.benefits} renderItem={renderBenefit} keyExtractor={item => item.id} showsVerticalScrollIndicator={false} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={s.header}>
      <CareLoungeHeader page="support"/>
      <View style={s.panel}><Text style={s.kicker}>A SMALL GUIDE, A BETTER EVERYDAY</Text><View style={s.row}><View style={s.icon}><Feather name="gift" size={22} color={theme.colors.scoreAccent}/></View><View style={s.flex}><Text style={s.heading}>알아두면 도움이 되는 혜택</Text><Text style={s.subtle}>청력 · 생활 · 돌봄의 공식 제도 안내</Text></View></View><View style={s.rule}/><Text style={s.body}>내게 필요한 지원을 살펴보고, 상세 카드에서 대상과 신청 절차를 확인하세요.</Text><Text style={s.subtle}>2026년 공식 자료를 요약한 정적 안내입니다. 실시간 정책 조회나 자격 심사·온라인 신청은 진행하지 않습니다.</Text></View>
      <Field label="복지혜택 검색" placeholder="보청기, 연금, 통신요금, 수어통역" value={welfare.query} onChangeText={welfare.setQuery} returnKeyType="search" maxLength={80}/>
      <SegmentedTabs value={welfare.category} onChange={welfare.changeCategory} options={benefitCategories}/>
      <View style={s.between}><Text accessibilityRole="header" style={s.heading}>{categoryLabel}</Text><Text style={s.subtle}>{welfare.benefits.length}개 안내</Text></View>
      {welfare.error ? <View style={s.notice}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityRole="alert" style={[sharedStyles.error, s.flex]}>{welfare.error}</Text></View> : null}
    </View>}
    ListEmptyComponent={<InfoState title="검색 조건에 맞는 혜택이 없습니다" description="다른 검색어 또는 지원 분야를 선택해 주세요."/>}
    ListFooterComponent={<View style={styles.footer}>{welfare.benefits.length === 0 ? <Button secondary label="전체 혜택 다시 보기" onPress={welfare.reset}/> : null}<View style={s.panel}><Text style={s.kicker}>BEFORE YOU APPLY</Text><Text style={s.heading}>신청 전, 세 가지 확인</Text><Text style={s.body}>{'01  나의 장애 등록·연령·소득 기준\n02  거주 지역과 담당 기관의 신청 절차\n03  최신 지원 금액·서류·접수 기간'}</Text><View style={s.divider}/><Text style={s.subtle}>{carePageCopy.support.tip}</Text><Text style={s.subtle}>지자체별 추가 혜택은 주소지 행정복지센터 또는 복지로에서 확인하세요. 앱에서 개인 건강·소득 정보를 수집하지 않습니다.</Text></View></View>}/>
  </KeyboardScreen></SafeAreaView>;
}
const styles = StyleSheet.create({ footer: { paddingTop: theme.spacing.sm, gap: theme.spacing.md } });
