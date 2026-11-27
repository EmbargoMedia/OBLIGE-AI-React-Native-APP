import React, { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { useScreenVisibility, type ScreenFocusNavigation } from '@/core/privacy/hooks/useScreenVisibility';
import { HearingBackground } from '@/shared/layout/HearingBackground';

interface NavigationSceneProps { children: ReactNode; navigation: ScreenFocusNavigation; }
export const NavigationScene = memo(function NavigationScene({ children, navigation }: NavigationSceneProps) {
  const visible = useScreenVisibility(navigation);
  // Keep drafts/scroll position mounted, but isolate inactive screens visually,
  // from touch input and from accessibility. Do not use freezeOnBlur: modal
  // cleanup and focus updates must still run on retained screens.
  return <View collapsable={false} pointerEvents={visible ? 'auto' : 'none'} accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'} style={[styles.scene, visible ? null : styles.hidden]}>
    <HearingBackground/>
    <View style={styles.content}>{children}</View>
  </View>;
});
const styles = StyleSheet.create({
  scene: { flex: 1, minHeight: 0, minWidth: 0, width: '100%', overflow: 'hidden', backgroundColor: theme.colors.heroStart },
  content: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' },
  hidden: { opacity: 0 },
});
