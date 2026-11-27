import React, { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppModal, ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { consentItems, privacyDocument, type ConsentKey } from '@/core/privacy/constants/consents';
import { IconButton } from '@/shared/ui/Controls';
interface ConsentDetailsProps { detail: ConsentKey | null; onClose: () => void; routeScoped?: boolean; }
export const ConsentDetails = memo(function ConsentDetails({ detail, onClose, routeScoped = false }: ConsentDetailsProps) {
  const item = consentItems.find(value => value.key === detail);
  const DetailsModal = routeScoped ? ScreenModal : AppModal;
  return <DetailsModal visible={Boolean(item)} animationType="fade" onRequestClose={onClose}>
    <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} style={styles.screen}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
        <View style={styles.panel}>
          <View style={styles.header}><Text accessibilityRole="header" style={styles.heading}>동의 내용</Text><IconButton icon="x" label="동의 내용 닫기" onPress={onClose}/></View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>{item?.label}</Text><Text style={styles.description}>{item?.detail}</Text>
            <View style={styles.divider}/><Text selectable style={styles.document}>{privacyDocument}</Text>
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  </DetailsModal>;
});
const styles = StyleSheet.create({
  screen: { flex: 1 }, safe: { flex: 1, alignItems: 'center' }, panel: { flex: 1, width: '100%', maxWidth: theme.layout.postContentMaxWidth },
  header: { paddingHorizontal: theme.spacing.pageInset, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: theme.colors.scoreBorder },
  heading: { color: theme.colors.scoreAccent, fontSize: theme.type.mediaTitle, fontWeight: '600', includeFontPadding: false }, scroll: { flex: 1 },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: theme.spacing.xxl }, title: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  description: { color: theme.colors.scoreAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false }, divider: { height: 1, backgroundColor: theme.colors.scoreBorder, marginVertical: theme.spacing.sm },
  document: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 28, includeFontPadding: false },
});
