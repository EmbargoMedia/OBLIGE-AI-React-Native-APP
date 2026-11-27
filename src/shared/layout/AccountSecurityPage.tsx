import React, { memo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
interface AccountSecurityPageProps { children: ReactNode; fullScreen?: boolean; }
export const AccountSecurityPage = memo(function AccountSecurityPage({ children, fullScreen = false }: AccountSecurityPageProps) {
  return <SafeAreaView edges={fullScreen ? ['top', 'bottom', 'left', 'right'] : ['bottom', 'left', 'right']} style={styles.safe}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} enabled={Platform.OS === 'ios'} style={styles.keyboard}><ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView></KeyboardAvoidingView></SafeAreaView>;
});
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: theme.colors.heroStart, alignItems: 'center' }, keyboard: { flex: 1, width: '100%', maxWidth: theme.layout.hearingMaxWidth }, scroll: { flex: 1 }, content: { gap: theme.spacing.lg, padding: theme.spacing.pageInset, paddingBottom: theme.spacing.xl } });
