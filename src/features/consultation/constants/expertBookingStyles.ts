import { StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';

export const expertBookingStyles = StyleSheet.create({
  panel: { padding: theme.spacing.md, gap: theme.spacing.md, borderRadius: theme.radii.md, backgroundColor: theme.colors.expertSurface, borderWidth: 1, borderColor: theme.colors.expertBorder },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, minWidth: 0 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: theme.spacing.sm },
  title: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  body: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
  subtle: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false, flexShrink: 1 },
  label: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  price: { color: theme.colors.scoreAccent, fontSize: theme.type.title, fontWeight: '700', lineHeight: 32, includeFontPadding: false },
  rule: { height: 1, backgroundColor: theme.colors.expertBorder },
  notice: { padding: theme.spacing.cardInset, gap: theme.spacing.sm, flexDirection: 'row', alignItems: 'flex-start', backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.sm },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
});
