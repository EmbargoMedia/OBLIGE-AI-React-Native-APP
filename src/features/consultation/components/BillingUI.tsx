import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
interface BillingHeroProps { eyebrow: string; title: string; description: string; children?: React.ReactNode; }
export const BillingHero = memo(function BillingHero({ eyebrow, title, description, children }: BillingHeroProps) {
  return <LinearGradient colors={[theme.colors.expertPanelStart, theme.colors.expertPanelEnd]} style={styles.hero}><Text style={styles.eyebrow}>{eyebrow}</Text><Text style={sharedStyles.title}>{title}</Text><Text style={sharedStyles.body}>{description}</Text>{children}</LinearGradient>;
});
interface BillingBadgeProps { label: string; test?: boolean; }
export const BillingBadge = memo(function BillingBadge({ label, test = false }: BillingBadgeProps) { return <View style={[styles.badge, test ? styles.test : null]}><Text style={styles.badgeText}>{label}</Text></View>; });
const styles = StyleSheet.create({ hero: { borderWidth: 1, borderColor: theme.colors.gold, borderRadius: theme.radii.lg, padding: theme.spacing.lg, gap: theme.spacing.cardInset }, eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 2, lineHeight: 20, includeFontPadding: false }, badge: { alignSelf: 'flex-start', paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.sm, borderRadius: theme.radii.pill, backgroundColor: theme.colors.expertBadge }, test: { borderWidth: 1, borderColor: theme.colors.gold }, badgeText: { color: theme.colors.scoreAccent, fontSize: theme.type.small, fontWeight: '600', lineHeight: 20, includeFontPadding: false } });
