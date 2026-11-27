import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

export const soundStyles = StyleSheet.create({
  scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.lg, gap: theme.spacing.md },
  heading: { gap: theme.spacing.sm, paddingTop: theme.spacing.sm },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.2, includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false },
  description: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  section: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  primary: { minHeight: theme.layout.controlHeight, borderWidth: 1, borderColor: theme.colors.scoreAccent, borderRadius: theme.radii.md, backgroundColor: theme.colors.panelEnd, padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  primaryText: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 24, fontWeight: '600', includeFontPadding: false },
  secondary: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  secondaryText: { color: theme.colors.scoreAccent, fontSize: theme.type.body, lineHeight: 24, fontWeight: '500', includeFontPadding: false },
  panel: { backgroundColor: theme.colors.heroMid, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, padding: theme.spacing.md, gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.7 },
  mainPressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },
});
