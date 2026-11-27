import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
export const wellnessStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.heroStart }, list: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center', padding: theme.spacing.pageInset, gap: theme.spacing.md, paddingBottom: theme.spacing.xl },
  stack: { gap: theme.spacing.md }, row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, flex: { flex: 1, minWidth: 0 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  card: { backgroundColor: theme.colors.hearingSurface, borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.lg, padding: theme.spacing.md, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 36, includeFontPadding: false },
  section: { color: theme.colors.text, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  body: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1.5, lineHeight: 20, includeFontPadding: false },
  value: { color: theme.colors.text, fontSize: theme.type.score, fontWeight: '600', lineHeight: 52, includeFontPadding: false },
  smallValue: { color: theme.colors.scoreAccent, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  success: { color: theme.colors.success, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  pressed: { opacity: 0.7, transform: [{ scale: 0.99 }] }, divider: { height: 1, backgroundColor: theme.colors.hearingBorder },
});
