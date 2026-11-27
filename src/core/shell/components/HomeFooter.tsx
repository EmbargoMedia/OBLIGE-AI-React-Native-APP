import React, { memo } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { SimpleLineIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { useKeyboardState } from '@/shared/hooks/useKeyboardState';
interface FooterItemProps { label: string; icon: React.ComponentProps<typeof SimpleLineIcons>['name']; active?: boolean; onPress: () => void; }
const FooterItem = memo(function FooterItem({ label, icon, active = false, onPress }: FooterItemProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} style={({ pressed }) => [styles.item, pressed ? styles.pressed : null]}>
    <View style={[styles.icon, active ? styles.active : null]}><SimpleLineIcons name={icon} size={theme.type.title} color={theme.colors.mediaMuted}/></View>
    <Text numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{label}</Text>
  </Pressable>;
});
interface HomeFooterProps { onHome: () => void; onSound?: () => void; onCommunity?: () => void; onAccount?: () => void; onPreview?: (label: string) => void; active?: 'home' | 'sound' | 'community' | 'account'; keepVisibleOnKeyboard?: boolean; }
export const HomeFooter = memo(function HomeFooter({ onHome, onSound, onCommunity, onAccount, onPreview, active = 'home', keepVisibleOnKeyboard = false }: HomeFooterProps) {
  const insets = useSafeAreaInsets();
  const { keyboardVisible } = useKeyboardState();
  if (keyboardVisible && !keepVisibleOnKeyboard) return null;
  const bottomInset = keyboardVisible ? 0 : insets.bottom;
  return <View style={[styles.footer, { minHeight: Platform.OS === 'web' ? Math.max(70, theme.layout.footerHeight) : bottomInset + 60, paddingBottom: Platform.OS === 'web' ? theme.spacing.sm : bottomInset + theme.spacing.sm }]}>
    <FooterItem label="발견" icon="compass" active={active === 'home'} onPress={onHome}/>
    <FooterItem label="무드에딧" icon="music-tone-alt" active={active === 'sound'} onPress={onSound ?? (() => onPreview?.('무드에딧'))}/>
    <FooterItem label="라운지" icon="cup" active={active === 'community'} onPress={onCommunity ?? (() => onPreview?.('라운지'))}/>
    <FooterItem label="마이" icon="user" active={active === 'account'} onPress={onAccount ?? (() => onPreview?.('마이'))}/>
  </View>;
});
const styles = StyleSheet.create({
  footer: { flexShrink: 0, flexDirection: 'row', paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm, backgroundColor: theme.colors.footer, borderTopWidth: 1, borderTopColor: theme.colors.footerBorder },
  item: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs, minHeight: 48 },
  label: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false, fontWeight: '400', textAlign: 'center' },
  active: { borderBottomColor: theme.colors.mediaMuted }, pressed: { opacity: 0.55 },
  icon: { minHeight: theme.spacing.xl, minWidth: theme.spacing.xl, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.colors.transparent },
  // Keep the home wellness caption typography in every state; a fine rule marks selection.
});
