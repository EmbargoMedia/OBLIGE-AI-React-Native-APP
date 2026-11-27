import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { carePageCopy, carePages, type CarePage } from '@/features/care/constants/careLounge';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import { useCareLoungeNavigation } from '@/features/care/hooks/useCareLoungeNavigation';
interface CareLoungeHeaderProps { page: CarePage; }
export const CareLoungeHeader = memo(function CareLoungeHeader({ page }: CareLoungeHeaderProps) {
  const navigation = useCareLoungeNavigation(); const copy = carePageCopy[page];
  return <View style={styles.stack}>
    <Pressable accessibilityRole="button" accessibilityLabel="홈의 서비스 경험으로 돌아가기" onPress={navigation.openHome} style={({ pressed }) => [styles.back, pressed ? s.pressed : null]}><Feather name="arrow-left" size={18} color={theme.colors.scoreAccent}/><Text style={s.subtle}>더 많은 서비스 경험</Text></Pressable>
    <View style={styles.hero}>{/* <Image source={require('@/assets/resort-stillness.webp')} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject} accessible={false}/> */}<LinearGradient colors={[theme.colors.mediaShade, theme.colors.heroMid, theme.colors.heroEnd]} style={styles.shade}><Text style={s.kicker}>{copy.eyebrow}</Text><Text accessibilityRole="header" style={s.title}>{copy.title}</Text><View style={s.rule}/><Text style={styles.caption}>{copy.caption}</Text></LinearGradient></View>
    <View style={styles.tabs}>{carePages.map(item => <Pressable key={item.value} accessibilityRole="tab" accessibilityState={{ selected: item.value === page }} onPress={() => navigation.openPage(item.value)} style={({ pressed }) => [styles.tab, item.value === page ? styles.selected : null, pressed ? s.pressed : null]}><Feather name={item.value === 'hospital' ? 'plus-circle' : item.value === 'center' ? 'headphones' : 'heart'} size={18} color={item.value === page ? theme.colors.scoreAccent : theme.colors.subtle}/><Text style={[styles.tabLabel, item.value === page ? styles.selectedLabel : null]}>{item.label}</Text></Pressable>)}</View>
  </View>;
});
const styles = StyleSheet.create({
  stack: { gap: theme.spacing.sm }, back: { minHeight: theme.layout.controlHeight, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingRight: theme.spacing.md },
  hero: { borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, overflow: 'hidden', minHeight: theme.layout.soundHeroHeight },
  shade: { minHeight: theme.layout.soundHeroHeight, padding: theme.spacing.pageInset, paddingVertical: theme.spacing.lg, gap: theme.spacing.sm },
  caption: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.scoreBorder },
  tab: { flex: 1, minHeight: theme.layout.controlHeight + theme.spacing.sm, gap: theme.spacing.xs, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: theme.colors.transparent, paddingVertical: theme.spacing.sm },
  selected: { borderBottomColor: theme.colors.scoreAccent }, tabLabel: { color: theme.colors.subtle, fontSize: theme.type.body, fontWeight: '500', includeFontPadding: false }, selectedLabel: { color: theme.colors.white, fontWeight: '600' },
});
