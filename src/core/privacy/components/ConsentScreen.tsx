import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useConsentForm } from '@/core/privacy/hooks/useConsentForm';
import { useAppEntry } from '@/core/privacy/hooks/useAppEntry';
import { BrandMark } from '@/shared/ui/BrandMark';
import { ConsentChecklist } from '@/core/privacy/components/ConsentChecklist';
import { ConsentDetails } from '@/core/privacy/components/ConsentDetails';
import { Button } from '@/shared/ui/Controls';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface ConsentScreenProps { }
export function ConsentScreen(_props: ConsentScreenProps) {
  const entry = useAppEntry();
  const form = useConsentForm();
  return <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} locations={[0, 0.72, 1]} style={styles.screen}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brand}><BrandMark/><Text style={styles.eyebrow}>A PERSONAL WELLNESS JOURNEY</Text></View>
        <View style={styles.intro}><Text accessibilityRole="header" style={styles.title}>나를 위한 시작</Text><Text style={styles.description}>오블리주가 개인정보를 이용하는 방식을 확인해 주세요.</Text></View>
        <MedicalWellnessDisclaimer compact/>
        <Text accessibilityRole="header" style={styles.sectionTitle}>개인정보 및 마케팅 활용 동의</Text>
        <ConsentChecklist choices={form.choices} all={form.all} disabled={entry.busy} onToggle={form.toggle} onToggleAll={form.toggleAll} onDetail={form.openDetail}/>
        {entry.error ? <View accessibilityRole="alert" style={styles.feedback}><Feather name="alert-circle" color={theme.colors.error} size={20}/><Text style={styles.error}>{entry.error}</Text></View> : null}
        {entry.error ? <Button secondary label="다시 불러오기" disabled={entry.busy} onPress={() => void entry.refresh()}/> : null}
        <Text style={styles.note}>국외 이전 동의는 제공된 전문에 이전 국가·업체 정보가 없어 수집하지 않습니다.</Text>
        <Button label="확인" busy={entry.busy} disabled={!form.valid} onPress={() => void entry.accept(form.choices)}/>
        <Text style={styles.note}>필수 항목만 동의하여 계속할 수 있습니다. 방문자의 선택은 이 기기에 저장되며, 회원가입 시 동의 내용을 다시 확인합니다.</Text>
      </ScrollView>
    </SafeAreaView>
    <ConsentDetails detail={form.detail} onClose={form.closeDetail}/>
  </LinearGradient>;
}
const styles = StyleSheet.create({
  screen: { flex: 1 }, safe: { flex: 1, alignItems: 'center' }, scroll: { flex: 1, width: '100%', maxWidth: theme.layout.homeMaxWidth }, content: { padding: theme.spacing.pageInset, paddingBottom: theme.spacing.xl, gap: theme.spacing.md },
  brand: { alignItems: 'center', paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.md, gap: theme.spacing.md }, eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 2, includeFontPadding: false },
  intro: { gap: theme.spacing.sm, marginBottom: theme.spacing.sm }, title: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 34, includeFontPadding: false },
  description: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false }, sectionTitle: { color: theme.colors.scoreAccent, fontSize: theme.type.section, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  note: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false }, feedback: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'flex-start' }, error: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
