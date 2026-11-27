import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
export const sharedStyles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden', backgroundColor: theme.colors.transparent },
  scroll: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' },
  flexText: { flex: 1, minWidth: 0, flexShrink: 1 },
  content: { padding: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl, gap: theme.spacing.md },
  title: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 32, includeFontPadding: false, flexShrink: 1 },
  sectionTitle: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
  body: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
  subtle: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, minWidth: 0 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, minWidth: 0 },
  card: { padding: theme.spacing.md, borderRadius: theme.radii.md, backgroundColor: theme.colors.scoreSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder, gap: theme.spacing.sm },
  pressed: { opacity: 0.65 },
  divider: { height: 1, backgroundColor: theme.colors.footerBorder, marginVertical: theme.spacing.sm },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26 },
});
