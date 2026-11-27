import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import { useCareFavorites } from '@/features/care/hooks/useCareFavorites';
import { useCareFavoritesNavigation } from '@/features/care/hooks/useCareFavoritesScreen';
import { Button } from '@/shared/ui/Controls';
import { CareFavoritesStatus } from '@/features/care/components/CareFavoritesStatus';
interface AccountCareFavoritesCardProps {}
export const AccountCareFavoritesCard = memo(function AccountCareFavoritesCard(_props: AccountCareFavoritesCardProps) {
  const favorites = useCareFavorites();
  const navigation = useCareFavoritesNavigation();
  return <View style={s.panel}><View style={s.between}><View style={[s.row, s.flex]}><Feather name="heart" size={22} color={theme.colors.scoreAccent}/><Text style={s.heading}>청력 케어 즐겨찾기</Text></View><Text accessibilityLiveRegion="polite" style={styles.count}>{favorites.loading ? '…' : `${favorites.records.length}곳`}</Text></View>
    <Text style={s.body}>마음에 드는 병원·센터 화면을 모아 보세요.</Text><Text style={s.subtle}>가상 기관 · 로그인 없이 이 기기에 보관</Text><CareFavoritesStatus/><Button secondary icon="heart" label="즐겨찾기 다시 보기" onPress={navigation.openFavorites}/>
  </View>;
});
const styles = StyleSheet.create({ count: { color: theme.colors.scoreAccent, fontSize: theme.type.mediaTitle, fontWeight: '600', includeFontPadding: false } });
