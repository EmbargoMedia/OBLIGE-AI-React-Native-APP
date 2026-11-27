import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
export const careLoungeStyles = StyleSheet.create({
  content: { paddingHorizontal: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl, width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center' },
  header: { gap: theme.spacing.md, marginBottom: theme.spacing.md },
  panel: { padding: theme.spacing.md, gap: theme.spacing.cardInset, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.scoreSurface },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, fontWeight: '600', letterSpacing: 1, lineHeight: theme.spacing.pageInset, includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: theme.spacing.xl, fontWeight: '600', includeFontPadding: false },
  heading: { color: theme.colors.text, fontSize: theme.type.section, lineHeight: 26, fontWeight: '600', includeFontPadding: false },
  body: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  subtle: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  small: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  icon: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm, backgroundColor: theme.colors.expertBadge },
  rule: { width: theme.spacing.heroInset, height: 1, backgroundColor: theme.colors.scoreAccent, marginVertical: theme.spacing.xs },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, padding: theme.spacing.cardInset, borderRadius: theme.radii.sm, backgroundColor: theme.colors.expertBadge, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  divider: { height: 1, backgroundColor: theme.colors.scoreBorder, marginVertical: theme.spacing.xs },
  card: { padding: theme.spacing.md, gap: theme.spacing.cardInset, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertSurface, borderRadius: theme.radii.md, marginBottom: theme.spacing.cardInset },
  pressed: { opacity: 0.7, transform: [{ scale: 0.985 }] },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.sm, flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 0 },
});
