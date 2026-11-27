import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useCareFavorites } from '@/features/care/hooks/useCareFavorites';
import { Button } from '@/shared/ui/Controls';
interface CareFavoritesStatusProps {}
export const CareFavoritesStatus = memo(function CareFavoritesStatus(_props: CareFavoritesStatusProps) {
  const favorites = useCareFavorites();
  if (!favorites.error) return null;
  return <View style={styles.error}><View style={styles.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityRole="alert" style={styles.text}>{favorites.error}</Text></View>{!favorites.ready ? <Button secondary label="즐겨찾기 다시 불러오기" disabled={favorites.busy} onPress={() => void favorites.reload()}/> : null}</View>;
});
const styles = StyleSheet.create({ error: { gap: theme.spacing.sm }, row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, text: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: theme.spacing.lg, includeFontPadding: false } });
