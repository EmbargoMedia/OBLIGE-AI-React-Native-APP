import React, { memo, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useListening } from '@/features/community/hooks/useListening';
import { CommunityPicker } from '@/features/community/components/CommunityPicker';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
interface CommunityReadingControlsProps { showSelectors?: boolean; showCountry?: boolean; loading?: boolean; error?: string; onRetry?: () => void; }
export const CommunityReadingControls = memo(function CommunityReadingControls({ showSelectors = true, showCountry = false, loading = false, error = '', onRetry }: CommunityReadingControlsProps) {
  const listening = useListening();
  const countries = useMemo(() => [{ value: 'all', label: '전 세계' }, ...listening.countries.map(item => ({ value: item.code, label: item.name, detail: item.code }))], [listening.countries]);
  const languages = useMemo(() => [{ value: 'original', label: '원문 보기' }, ...listening.languages.map(item => ({ value: item.code, label: item.native_name, detail: item.name }))], [listening.languages]);
  if (!showSelectors && !loading && !error) return null;
  return <View style={styles.wrap}>{showSelectors ? <View style={sharedStyles.row}>{showCountry ? <CommunityPicker label={`국가 · ${listening.countries.length || 50}개`} value={listening.country} options={countries} onChange={listening.setCountry} disabled={listening.loading}/> : null}<CommunityPicker label={`읽기 언어 · ${listening.languages.length || 50}개`} icon="type" value={listening.language} options={languages} onChange={listening.setLanguage} disabled={listening.loading}/></View> : null}
    <View style={styles.status}>{loading ? <ActivityIndicator size="small" color={theme.colors.scoreAccent}/> : <Feather name={error || listening.error ? 'alert-circle' : 'globe'} size={14} color={error || listening.error ? theme.colors.error : theme.colors.scoreAccent}/>}<Text accessibilityLiveRegion="polite" style={[styles.caption, error || listening.error ? sharedStyles.error : null]}>{listening.error || error || (listening.loading ? '국가와 언어를 불러오는 중' : loading ? '선택한 언어로 번역 중 · 원문을 표시합니다' : listening.language === 'original' ? '원문으로 읽고 있습니다' : 'AI 번역 · 제목, 내용, 작성자와 댓글')}</Text>{error || listening.error ? <Pressable accessibilityRole="button" accessibilityLabel="번역 또는 언어 목록 다시 불러오기" onPress={listening.error ? listening.retry : onRetry} style={({ pressed }) => [styles.retry, pressed ? sharedStyles.pressed : null]}><Feather name="refresh-cw" size={16} color={theme.colors.scoreAccent}/></Pressable> : null}</View>
  </View>;
});
const styles = StyleSheet.create({ wrap: { gap: theme.spacing.sm }, status: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, caption: { flex: 1, color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false }, retry: { minWidth: theme.layout.controlHeight, minHeight: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' } });
