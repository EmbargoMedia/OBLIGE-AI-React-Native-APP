import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
interface CareFavoriteButtonProps { name: string; saved: boolean; disabled: boolean; onPress: () => void; }
export const CareFavoriteButton = memo(function CareFavoriteButton({ name, saved, disabled, onPress }: CareFavoriteButtonProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${name} ${saved ? '즐겨찾기 해제' : '기기 즐겨찾기에 저장'}`} accessibilityState={{ selected: saved, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.button, saved ? styles.saved : null, pressed || disabled ? styles.pressed : null]}>
    {disabled && !saved ? <ActivityIndicator size="small" color={theme.colors.scoreAccent}/> : <Feather name="heart" size={22} color={saved ? theme.colors.scoreAccent : theme.colors.subtle}/>}
  </Pressable>;
});
const styles = StyleSheet.create({
  button: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface },
  saved: { backgroundColor: theme.colors.expertBadge, borderColor: theme.colors.scoreAccent }, pressed: { opacity: 0.6 },
});
