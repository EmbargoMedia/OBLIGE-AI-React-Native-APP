import { Platform, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
// Soul: participants and caregivers privately record listening experiences, feeling calm, cared for and informed.
// Context: a private hearing wellness suite. Hooks: listening progress, ear/frequency records.
// Material: matte layered Stage. Signatures: Oblige black/purple, hotel photography, white editorial type and quiet hairlines.
export const hearingStyles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.hearingCanvas },
  list: { flex: 1, minHeight: 0 },
  content: { width: '100%', maxWidth: theme.layout.hearingMaxWidth, alignSelf: 'center', padding: theme.spacing.pageInset, paddingBottom: theme.spacing.xl, gap: theme.spacing.lg },
  stack: { gap: theme.spacing.lg, minWidth: 0 },
  card: { padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface, gap: theme.spacing.md },
  hero: { paddingVertical: theme.spacing.lg, gap: theme.spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.colors.hearingBorder },
  kicker: { color: theme.colors.hearingSubtle, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.5, includeFontPadding: false },
  title: { color: theme.colors.hearingText, fontFamily: Platform.OS === 'android' ? theme.fonts.androidSerif : theme.fonts.serif, fontSize: theme.type.title, lineHeight: 36, fontWeight: '600', includeFontPadding: false },
  section: { color: theme.colors.hearingText, fontSize: theme.type.section, lineHeight: 29, fontWeight: '600', includeFontPadding: false },
  body: { color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  muted: { color: theme.colors.hearingSubtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  caption: { color: theme.colors.hearingSubtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  choice: { minHeight: theme.layout.controlHeight, padding: theme.spacing.cardInset, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  selected: { borderColor: theme.colors.hearingAccent, backgroundColor: theme.colors.hearingSelected },
  optionText: { flex: 1, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  optionList: { gap: theme.spacing.sm },
  checkbox: { width: theme.spacing.lg, height: theme.spacing.lg, borderRadius: theme.spacing.xs, borderWidth: 1, borderColor: theme.colors.hearingSubtle, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: theme.colors.hearingAccent },
  pressed: { opacity: 0.7 }, disabled: { opacity: 0.45 },
  track: { height: 2, borderRadius: theme.radii.pill, backgroundColor: theme.colors.hearingBorder, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.hearingAccent },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  success: { color: theme.colors.success, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  actions: { gap: theme.spacing.sm, paddingTop: theme.spacing.sm },
  dateRow: { flexDirection: 'row', gap: theme.spacing.sm },
  overlay: { flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.overlay, alignItems: 'center', justifyContent: 'center' },
  sheet: { width: '100%', maxWidth: theme.layout.homeMaxWidth, maxHeight: '90%', backgroundColor: theme.colors.hearingSurface, borderRadius: theme.radii.lg, padding: theme.spacing.md, gap: theme.spacing.md },
});
