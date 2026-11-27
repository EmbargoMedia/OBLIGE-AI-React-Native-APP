import React, { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import { sharedStyles } from '@/shared/theme/styles';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { useCareFavoritesScreen } from '@/features/care/hooks/useCareFavoritesScreen';
import { WellnessScreen } from '@/core/shell/components/WellnessScreen';
import { CarePlaceCard } from '@/features/care/components/CarePlaceCard';
import { CarePlaceDetail } from '@/features/care/components/CarePlaceDetail';
import { CareFavoritesStatus } from '@/features/care/components/CareFavoritesStatus';
import { InfoState } from '@/shared/ui/Controls';
interface CareFavoritesScreenProps {}
export function CareFavoritesScreen(_props: CareFavoritesScreenProps) {
  const screen = useCareFavoritesScreen();
  const renderItem = useCallback(({ item }: { item: CarePlace }) => <CarePlaceCard place={item} onPress={() => screen.selectPlace(item)}/>, [screen.selectPlace]);
  return <WellnessScreen><FlatList style={sharedStyles.scroll} data={screen.favorites.places} keyExtractor={item => item.id} renderItem={renderItem} contentContainerStyle={s.content} showsVerticalScrollIndicator={false} refreshing={screen.favorites.loading} onRefresh={() => { if (!screen.favorites.busy) void screen.favorites.reload(); }} ListHeaderComponent={<View style={s.header}><Text style={s.kicker}>OBLIGE / SAVED CARE</Text><Text accessibilityRole="header" style={s.title}>나의 청력 케어</Text><Text style={s.body}>즐겨찾기 {screen.favorites.places.length}곳</Text><Text style={s.subtle}>가상 기관 · 기기 저장 · 다른 기기와 동기화하지 않습니다.</Text><CareFavoritesStatus/></View>} ListEmptyComponent={<InfoState loading={screen.favorites.loading} error={Boolean(screen.favorites.error)} title={screen.favorites.loading ? '즐겨찾기를 불러오는 중' : screen.favorites.error ? '즐겨찾기 저장소를 확인해 주세요' : '아직 담아둔 기관이 없습니다'} description={screen.favorites.error ? undefined : '청력병원·센터 카드의 하트를 눌러 담아 보세요. 계정 연결은 필요하지 않습니다.'}/> } ListFooterComponent={<View style={styles.footer}><Text style={s.subtle}>하트를 다시 누르면 즐겨찾기에서 삭제됩니다. 시설 사진은 실제 기관 사진이 아닌 참고용입니다.</Text></View>}/>
    {screen.selectedPlace ? <CarePlaceDetail key={screen.selectedPlace.id} place={screen.selectedPlace} onClose={screen.closePlace}/> : null}
  </WellnessScreen>;
}
const styles = StyleSheet.create({ footer: { paddingVertical: theme.spacing.md } });
