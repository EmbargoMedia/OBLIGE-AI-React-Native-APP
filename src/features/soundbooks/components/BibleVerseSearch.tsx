import React, { memo, useCallback } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import type { BibleVerseResult } from '@/features/soundbooks/services/bibleVerseSearchService';
import { useBibleVerseSearch } from '@/features/soundbooks/hooks/useBibleVerseSearch';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { IconButton } from '@/shared/ui/Controls';

interface BibleVerseSearchProps {
  book: SoundBook | undefined;
  loading: boolean;
  error: string;
  disabled: boolean;
  onRetry: () => void;
  onSelect: (result: BibleVerseResult) => void;
  onClose: () => void;
}
interface VerseResultCardProps { verse: BibleVerseResult; disabled: boolean; onSelect: (result: BibleVerseResult) => void; }
const VerseResultCard = memo(function VerseResultCard({ verse, disabled, onSelect }: VerseResultCardProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${verse.reference}, ${verse.text}, 구절로 이동`} disabled={disabled} onPress={() => onSelect(verse)} style={({ pressed }) => [styles.result, pressed ? styles.pressed : null, disabled ? styles.disabled : null]}>
    <View style={styles.resultHeading}><Text style={styles.reference}>{verse.reference}</Text><Feather name="arrow-up-right" size={18} color={theme.colors.bookAccent}/></View>
    <Text numberOfLines={3} style={styles.verse}>{verse.text}</Text>
  </Pressable>;
});
export const BibleVerseSearch = memo(function BibleVerseSearch({ book, loading, error, disabled, onRetry, onSelect, onClose }: BibleVerseSearchProps) {
  const search = useBibleVerseSearch(book, loading, onSelect);
  const renderResult = useCallback(({ item }: { item: BibleVerseResult }) => <VerseResultCard verse={item} disabled={disabled} onSelect={search.select}/>, [disabled, search.select]);
  const emptyTitle = loading ? '성경 본문을 불러오는 중…' : error || (!search.ready ? '내려받은 본문이 없습니다.' : search.searching ? '구절을 찾는 중…' : !search.query.trim() ? '마음에 남은 구절을 찾아보세요.' : '일치하는 구절이 없습니다.');
  return <ScreenModal visible onRequestClose={onClose} onRouteBlur={onClose}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} enabled={Platform.OS === 'ios'} style={styles.flex}>
        <View style={styles.content}>
          <View style={styles.header}><View style={styles.flex}><Text accessibilityRole="header" style={styles.title}>성경 구절 검색</Text><Text style={styles.edition}>개역한글판 · 대한성서공회</Text></View><IconButton icon="x" label="성경 검색 닫기" color={theme.colors.bookInk} onPress={onClose}/></View>
          <View style={styles.searchBlock}><Text style={styles.label}>구절 또는 책·장·절 검색</Text><View style={styles.inputRow}><Feather name="search" size={20} color={theme.colors.bookAccent}/><TextInput accessibilityLabel="성경 구절 또는 책 장 절 검색" placeholder="예: 사랑, 요한복음 3:16" placeholderTextColor={theme.colors.bookMuted} value={search.query} onChangeText={search.changeQuery} maxLength={120} autoCorrect={false} returnKeyType="search" selectionColor={theme.colors.bookAccent} style={styles.input}/>{search.query ? <IconButton icon="x" label="성경 검색어 지우기" color={theme.colors.bookMuted} onPress={search.clear}/> : null}</View><Text style={styles.hint}>기기에 내려받은 본문에서 검색합니다.</Text></View>
          <View style={styles.summary}>{search.searching || loading ? <ActivityIndicator size="small" color={theme.colors.bookAccent}/> : <Feather name="book-open" size={18} color={theme.colors.bookAccent}/>}<Text accessibilityLiveRegion="polite" style={styles.label}>{search.searching ? '검색 중' : search.query.trim() && search.ready ? `검색 결과 ${search.total.toLocaleString()}절` : '책·장·절을 선택하면 해당 구절로 이동합니다.'}</Text></View>
          <FlatList style={styles.flex} data={search.results} renderItem={renderResult} keyExtractor={item => item.key} extraData={disabled} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={styles.results} onEndReached={search.loadMore} onEndReachedThreshold={0.4}
            ListEmptyComponent={<View style={styles.empty}>{error ? <Feather name="alert-circle" size={24} color={theme.colors.bookAccent}/> : null}<Text accessibilityRole={error ? 'alert' : undefined} style={styles.verse}>{emptyTitle}</Text>{error ? <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.retry, pressed ? styles.pressed : null]}><Text style={styles.reference}>본문 다시 불러오기</Text></Pressable> : null}</View>}
            ListFooterComponent={search.hasMore ? <Pressable accessibilityRole="button" onPress={search.loadMore} style={({ pressed }) => [styles.retry, pressed ? styles.pressed : null]}><Text style={styles.reference}>다음 검색 결과 보기</Text></Pressable> : null}/>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </ScreenModal>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.bookSurface },
  flex: { flex: 1, minHeight: 0, minWidth: 0 },
  content: { flex: 1, minHeight: 0, width: '100%', maxWidth: theme.layout.hearingMaxWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, borderBottomWidth: 1, borderColor: theme.colors.bookRule },
  title: { color: theme.colors.bookInk, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 30, includeFontPadding: false },
  edition: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  searchBlock: { paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.md, gap: theme.spacing.sm },
  label: { flexShrink: 1, color: theme.colors.bookAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  inputRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: theme.spacing.cardInset, gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.bookAccent, borderRadius: theme.radii.sm, backgroundColor: theme.colors.bookWash },
  input: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, color: theme.colors.bookInk, fontSize: theme.type.body, paddingVertical: theme.spacing.sm, includeFontPadding: false },
  hint: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  summary: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.md },
  results: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.lg },
  result: { paddingVertical: theme.spacing.md, gap: theme.spacing.sm, borderBottomWidth: 1, borderColor: theme.colors.bookRule },
  resultHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  reference: { flexShrink: 1, color: theme.colors.bookAccent, fontSize: theme.type.body, lineHeight: 26, fontWeight: '600', includeFontPadding: false },
  verse: { color: theme.colors.bookInk, fontSize: theme.type.body, lineHeight: 28, includeFontPadding: false },
  empty: { paddingVertical: theme.spacing.lg, gap: theme.spacing.md },
  retry: { minHeight: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.bookWash, borderRadius: theme.radii.sm, padding: theme.spacing.cardInset, marginTop: theme.spacing.sm },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
});
