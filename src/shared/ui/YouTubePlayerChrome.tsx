import React, { memo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';

interface YouTubePlayerChromeProps {
  children: ReactNode;
  expanded?: boolean;
  status: 'loading' | 'ready' | 'error';
  error: string;
  blocked: boolean;
  onRetry: () => void;
  onExternal: () => void;
}
export const YouTubePlayerChrome = memo(function YouTubePlayerChrome({ children, expanded, status, error, blocked, onRetry, onExternal }: YouTubePlayerChromeProps) {
  return <View style={[styles.root, expanded ? styles.expanded : null]}>
    {status === 'error' ? <View accessibilityRole="alert" style={[styles.errorPanel, expanded ? styles.expanded : null]}>
      <Feather name="alert-circle" size={24} color={theme.colors.error}/><Text style={styles.error}>{error}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="YouTube 재생 다시 시도" onPress={onRetry} style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}><Text style={styles.buttonText}>다시 시도</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="YouTube에서 영상 열기" onPress={onExternal} style={({ pressed }) => [styles.button, pressed ? styles.pressed : null]}><Feather name="external-link" size={18} color={theme.colors.white}/><Text style={styles.buttonText}>YouTube에서 열기</Text></Pressable>
    </View> : <View style={[styles.stage, expanded ? styles.expandedStage : null]}>{children}</View>}
    {status === 'loading' ? <View accessibilityLiveRegion="polite" style={styles.notice}><ActivityIndicator color={theme.colors.unread} size="small"/><Text style={styles.hint}>영상을 불러오고 있습니다.</Text></View> : blocked ? <View accessibilityLiveRegion="polite" style={styles.notice}><Feather name="play-circle" size={18} color={theme.colors.white}/><Text style={styles.hint}>영상의 재생 버튼을 눌러 주세요.</Text></View> : null}
  </View>;
});
const styles = StyleSheet.create({
  root: { width: '100%', minWidth: 0, backgroundColor: theme.colors.background },
  expanded: { flex: 1, minHeight: 0 },
  stage: { width: '100%', height: theme.layout.youtubeMinHeight, overflow: 'hidden' },
  expandedStage: { flex: 1, height: undefined, minHeight: theme.layout.youtubeMinHeight },
  errorPanel: { minHeight: theme.layout.youtubeMinHeight, padding: theme.spacing.md, gap: theme.spacing.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.chatAssistant },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  button: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.md, borderRadius: theme.radii.sm, backgroundColor: theme.colors.chatInput },
  buttonText: { color: theme.colors.white, fontSize: theme.type.caption, fontWeight: '600', includeFontPadding: false },
  notice: { flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.cardInset, alignItems: 'center', backgroundColor: theme.colors.chatAssistant },
  hint: { flex: 1, color: theme.colors.chatHint, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false },
  pressed: { opacity: 0.65 },
});
