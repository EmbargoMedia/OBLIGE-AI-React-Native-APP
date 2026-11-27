import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { useHeaderLayout } from '@/shared/hooks/useHeaderLayout';
import { BrandMark } from '@/shared/ui/BrandMark';

interface AppHeaderProps { beforeNavigate?: () => void; reduceBottomSpacing?: boolean; }
export const AppHeader = memo(function AppHeader({ reduceBottomSpacing = false }: AppHeaderProps) {
  const layout = useHeaderLayout();
  return <View onLayout={layout.onLayout} style={[styles.header, layout.compact ? styles.compactHeader : null, reduceBottomSpacing ? { paddingBottom: (layout.compact ? theme.spacing.xs : theme.spacing.pageInset) / 2 } : null]}>
    <BrandMark width={layout.logoWidth}/>
  </View>;
});
const styles = StyleSheet.create({
  header: { flexShrink: 0, minWidth: 0, paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.pageInset, gap: theme.spacing.sm, alignItems: 'center', backgroundColor: theme.colors.transparent },
  compactHeader: { paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.xs },
});
