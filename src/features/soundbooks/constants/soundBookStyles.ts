import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
export const soundBookStyles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background },
  list: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center', padding: theme.spacing.pageInset, gap: theme.spacing.lg, paddingBottom: theme.spacing.xl },
  header: { gap: theme.spacing.md, marginBottom: theme.spacing.lg },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.6, fontWeight: '600', includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false },
  heading: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  body: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  caption: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false },
  panel: { padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface, gap: theme.spacing.cardInset },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.72, transform: [{ scale: 0.985 }] },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  success: { color: theme.colors.success, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
