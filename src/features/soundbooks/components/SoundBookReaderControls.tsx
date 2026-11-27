import React, { memo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { soundBookMusicRates, soundBookScrollRates, type SoundBookReaderPanel } from '@/features/soundbooks/constants/soundBookReader';
import type { SoundBookReaderValue } from '@/features/soundbooks/hooks/useSoundBookReader';
import { IconButton } from '@/shared/ui/Controls';
import { BibleChapterPicker } from '@/features/soundbooks/components/BibleChapterPicker';
import { BibleVerseSearch } from '@/features/soundbooks/components/BibleVerseSearch';

interface SoundBookReaderControlsProps { reader: SoundBookReaderValue; }
interface SettingButtonProps { label: string; selected?: boolean; onPress: () => void; }
const SettingButton = memo(function SettingButton({ label, selected = false, onPress }: SettingButtonProps) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [styles.option, selected ? styles.selectedOption : null, pressed ? s.pressed : null]}><Text style={[styles.optionText, selected ? styles.selectedText : null]}>{label}</Text></Pressable>;
});
export const SoundBookReaderControls = memo(function SoundBookReaderControls({ reader }: SoundBookReaderControlsProps) {
  const { book, player, readingScroll } = reader;
  if (!book) return null;
  const panelTitles: Record<SoundBookReaderPanel, string> = { none: '', volume: '음량', speed: '음악 재생 속도', reading: '페이지 넘김 옵션', chapters: reader.content.isBible ? '성경 · 책과 장 선택' : '목차', bookmarks: '이 책의 책갈피', search: '성경 구절 검색' };
  const loading = player.isLoading || player.isBuffering;
  return <View style={styles.footer}>
    {reader.panel === 'search' && reader.content.isBible ? <BibleVerseSearch book={book} loading={reader.content.loading} error={reader.content.error} disabled={!reader.library.ready} onRetry={reader.content.retry} onSelect={reader.goToVerse} onClose={reader.closePanel}/> : null}
    {reader.panel !== 'none' && reader.panel !== 'search' ? <ScreenModal visible transparent onRequestClose={reader.closePanel} onRouteBlur={reader.closePanel}><SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.modalBackdrop}><Pressable accessibilityRole="button" accessibilityLabel="옵션 닫기" onPress={reader.closePanel} style={StyleSheet.absoluteFillObject}/><View style={styles.panel}>
      <View style={styles.between}><Text style={styles.panelTitle}>{panelTitles[reader.panel]}</Text><IconButton icon="x" label="옵션 닫기" color={theme.colors.bookMuted} onPress={reader.closePanel}/></View>
      {reader.panel === 'volume' ? <View><View style={styles.between}><Feather name="volume-1" size={20} color={theme.colors.bookMuted}/><Text style={styles.optionText}>{Math.round(player.volume * 100)}%</Text><Feather name="volume-2" size={20} color={theme.colors.bookMuted}/></View><Slider accessibilityLabel="배경 음악 음량" minimumValue={0} maximumValue={0.5} step={0.01} value={player.volume} onValueChange={reader.changeVolume} minimumTrackTintColor={theme.colors.bookAccent} maximumTrackTintColor={theme.colors.bookRule} thumbTintColor={theme.colors.bookAccent} style={styles.slider}/></View> : null}
      {reader.panel === 'speed' ? <FlatList horizontal data={[...soundBookMusicRates]} keyExtractor={item => String(item)} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.options} renderItem={({ item }) => <SettingButton label={`${item}×`} selected={player.rate === item} onPress={() => reader.changeMusicRate(item)}/>}/> : null}
      {reader.panel === 'reading' ? <View style={styles.readingOptions}><View style={styles.options}><SettingButton label="직접 넘기기" selected={!readingScroll.autoScroll} onPress={readingScroll.stop}/><SettingButton label="자동 스크롤" selected={readingScroll.autoScroll} onPress={() => { if (reader.mode !== 'text') reader.changeMode('text'); if (!readingScroll.autoScroll) readingScroll.toggle(); }}/></View><View style={styles.options}>{soundBookScrollRates.map((rate, index) => <SettingButton key={rate} label={['느리게', '보통', '빠르게'][index]} selected={readingScroll.scrollRate === rate} onPress={() => readingScroll.changeRate(rate)}/>)}</View></View> : null}
      {reader.panel === 'bookmarks' ? reader.bookBookmarks.length === 0 ? <Text style={styles.emptyBookmarks}>상단 책갈피 아이콘으로 현재 장을 남겨 보세요. 마이페이지에서도 다시 볼 수 있습니다.</Text> : <FlatList style={styles.chapterList} data={reader.bookBookmarks} keyExtractor={item => item.key} showsVerticalScrollIndicator={false} renderItem={({ item }) => <View style={styles.chapterItem}><Pressable accessibilityRole="button" accessibilityLabel={`${item.chapterTitle} 책갈피에서 읽기`} onPress={() => { reader.goToPage(item.pageIndex); reader.changeMode('text'); reader.closePanel(); }} style={({ pressed }) => [styles.bookmarkOpen, pressed ? s.pressed : null]}><Feather name="bookmark" size={18} color={theme.colors.bookAccent}/><Text style={styles.optionText}>{item.chapterTitle}</Text></Pressable><IconButton icon="x" label={`${item.chapterTitle} 책갈피 삭제`} disabled={reader.library.busy} color={theme.colors.bookMuted} onPress={() => { void reader.library.removeBookmark(book.id, item.pageIndex); }}/></View>}/> : null}
      {reader.panel === 'chapters' ? reader.content.isBible ? <BibleChapterPicker pageIndex={reader.pageIndex} onSelect={index => { reader.goToPage(index); reader.changeMode('text'); reader.closePanel(); }}/> : <FlatList style={styles.chapterList} data={book.pages} keyExtractor={item => item.title} showsVerticalScrollIndicator={false} renderItem={({ item, index }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: index === reader.pageIndex }} onPress={() => { reader.goToPage(index); reader.changeMode('text'); reader.closePanel(); }} style={({ pressed }) => [styles.chapterItem, pressed ? s.pressed : null]}><Text style={[styles.optionText, index === reader.pageIndex ? styles.selectedText : null]}>{item.title}</Text><Feather name={index === reader.pageIndex ? 'check' : 'chevron-right'} size={18} color={theme.colors.bookAccent}/></Pressable>}/> : null}
    </View></SafeAreaView></ScreenModal> : null}
    {!reader.isGeneralBook && player.error ? <View style={styles.errorRow}><Feather name="alert-circle" size={16} color={theme.colors.error}/><Text accessibilityRole="alert" style={styles.error}>{player.error}</Text></View> : null}
    <View style={styles.pageRow}><IconButton icon="chevron-left" label="이전 장" disabled={reader.pageIndex === 0} color={theme.colors.mediaMuted} onPress={() => reader.goToPage(reader.pageIndex - 1)}/><View style={styles.pageProgress}><View style={styles.progressRail}><View style={[styles.progressFill, { width: `${(reader.pageIndex + 1) / book.pages.length * 100}%` }]}/></View><Text style={styles.pageLabel}>{reader.pageIndex + 1} / {book.pages.length}{readingScroll.autoScroll ? ' · 자동 스크롤' : ''}</Text></View><IconButton icon="chevron-right" label="다음 장" disabled={reader.pageIndex === book.pages.length - 1} color={theme.colors.mediaMuted} onPress={() => reader.goToPage(reader.pageIndex + 1)}/>{reader.isGeneralBook ? <IconButton icon="menu" label="페이지 넘김 옵션" color={theme.colors.mediaMuted} onPress={() => reader.togglePanel('reading')}/> : null}</View>
    {!reader.isGeneralBook ? <View style={styles.transport}>
      <Pressable accessibilityRole="button" accessibilityLabel={`음량 조절, ${Math.round(player.volume * 100)}퍼센트`} onPress={() => reader.togglePanel('volume')} style={({ pressed }) => [styles.control, pressed ? s.pressed : null]}><Feather name={player.volume === 0 ? 'volume-x' : 'volume-2'} size={20} color={theme.colors.mediaMuted}/></Pressable>
      <IconButton icon="skip-back" label="이전 음악" disabled={!reader.musicMatches || loading} color={theme.colors.mediaMuted} onPress={reader.previousMusic}/>
      <Pressable accessibilityRole="button" accessibilityLabel={reader.musicMatches && player.isPlaying ? '배경 음악 일시정지' : '배경 음악 재생'} accessibilityState={{ busy: loading }} disabled={player.isLoading} onPress={() => void reader.toggleMusic()} style={({ pressed }) => [styles.play, pressed ? s.pressed : null]}>{loading ? <ActivityIndicator color={theme.colors.bookInk}/> : <Feather name={reader.musicMatches && player.isPlaying ? 'pause' : 'play'} size={24} color={theme.colors.bookInk}/>}</Pressable>
      <IconButton icon="skip-forward" label="다음 음악" disabled={!reader.musicMatches || loading} color={theme.colors.mediaMuted} onPress={reader.nextMusic}/>
      <Pressable accessibilityRole="button" accessibilityLabel={`음악 속도 조절, ${player.rate}배`} onPress={() => reader.togglePanel('speed')} style={({ pressed }) => [styles.control, pressed ? s.pressed : null]}><Text style={styles.speed}>{player.rate}×</Text></Pressable>
      <IconButton icon="menu" label="페이지 넘김 옵션" color={theme.colors.mediaMuted} onPress={() => reader.togglePanel('reading')}/>
    </View> : null}
    {!reader.isGeneralBook ? <Pressable accessibilityRole="button" accessibilityLabel="배경 음악 출처 보기" onPress={reader.openCredits} style={({ pressed }) => [styles.credit, pressed ? s.pressed : null]}><Text numberOfLines={1} style={styles.track}>배경 음악 · {reader.musicMatches ? player.track?.title : '재생을 눌러 시작'}</Text></Pressable> : null}
  </View>;
});
const styles = StyleSheet.create({
  footer: { flexShrink: 0, backgroundColor: theme.colors.bookPlayer, paddingHorizontal: theme.spacing.sm, paddingBottom: theme.spacing.sm, borderTopWidth: 1, borderColor: theme.colors.mediaBorder },
  modalBackdrop: { flex: 1, minHeight: 0, backgroundColor: theme.colors.overlay, padding: theme.spacing.md, alignItems: 'center', justifyContent: 'center' },
  panel: { width: '100%', maxWidth: theme.layout.homeMaxWidth, paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, borderRadius: theme.radii.md, backgroundColor: theme.colors.bookSurface, shadowColor: theme.colors.expertShadow, shadowOffset: { width: 0, height: theme.spacing.sm }, shadowOpacity: 0.2, shadowRadius: theme.spacing.lg, elevation: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panelTitle: { color: theme.colors.bookInk, fontSize: theme.type.section, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  options: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
  option: { minHeight: theme.layout.controlHeight, paddingHorizontal: theme.spacing.cardInset, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.bookRule, justifyContent: 'center', alignItems: 'center' },
  selectedOption: { borderColor: theme.colors.bookAccent, backgroundColor: theme.colors.bookWash },
  optionText: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 24, includeFontPadding: false },
  selectedText: { color: theme.colors.bookAccent, fontWeight: '600' },
  slider: { width: '100%', height: theme.layout.controlHeight },
  readingOptions: { gap: theme.spacing.sm },
  chapterList: { height: theme.layout.soundHeroHeight, flexGrow: 0 },
  bookmarkOpen: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  emptyBookmarks: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, paddingVertical: theme.spacing.md, includeFontPadding: false },
  chapterItem: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: theme.spacing.sm, gap: theme.spacing.sm },
  pageRow: { flexDirection: 'row', alignItems: 'center' },
  pageProgress: { flex: 1, gap: theme.spacing.xs, alignItems: 'center' },
  progressRail: { width: '100%', height: theme.layout.bookProgressHeight, borderRadius: theme.radii.pill, backgroundColor: theme.colors.mediaBorder, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: theme.colors.scoreAccent },
  pageLabel: { color: theme.colors.mediaMuted, fontSize: theme.type.small, includeFontPadding: false },
  transport: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' },
  control: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  play: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, backgroundColor: theme.colors.bookSurface, alignItems: 'center', justifyContent: 'center' },
  speed: { color: theme.colors.scoreAccent, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  credit: { minHeight: theme.layout.controlHeight, justifyContent: 'center', paddingHorizontal: theme.spacing.sm },
  track: { textAlign: 'center', color: theme.colors.mediaMuted, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  errorRow: { flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.sm },
  error: { flex: 1, color: theme.colors.error, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
});
