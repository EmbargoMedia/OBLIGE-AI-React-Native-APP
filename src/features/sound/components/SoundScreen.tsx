import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import { soundBookCollectionTitle, soundBookCollectionKicker } from '@/features/soundbooks/constants/soundBooks';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';
import { useSampleAdBanners } from '@/features/home/hooks/useSampleAdBanners';
import { AdBannerCarousel } from '@/features/home/components/AdBannerCarousel';
import { SoundFavorites } from '@/features/sound/components/SoundFavorites';
import { SoundBookEntryCard } from '@/features/soundbooks/components/SoundBookEntryCard';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundScreenProps { title?: string; }
interface SoundDestination { id: 'mood' | 'collections' | 'books'; title: string; description: string; kicker: string; }
const destinations: SoundDestination[] = [
  { id: 'mood', title: '기분 선택 · AI 추천', description: '오늘의 마음에 맞는 3곡을 만나보세요.', kicker: 'FOR YOUR MOOD' },
  { id: 'collections', title: '사운드 컬렉션', description: '리조트의 여유를 담은 6개의 컬렉션', kicker: 'YOUR PRIVATE RETREAT' },
  { id: 'books', title: soundBookCollectionTitle, description: '한 권의 책, 나만의 쉼.', kicker: soundBookCollectionKicker },
];
export function SoundScreen({ title = '무드에딧' }: SoundScreenProps) {
  const sound = useWellbeingSound();
  const navigation = useSoundNavigation();
  const advertising = useSampleAdBanners();
  const renderDestination = useCallback(({ item }: { item: SoundDestination }) => item.id === 'books' ? <SoundBookEntryCard/> : <Pressable accessibilityRole="button" accessibilityLabel={`${item.title} 페이지 열기`} onPress={item.id === 'mood' ? navigation.openMood : navigation.openCollections} style={({ pressed }) => [styles.destination, pressed ? soundStyles.mainPressed : null]}>
    <Image source={item.id === 'mood' ? wellbeingCollectionArtwork.meditation : wellbeingCollectionArtwork.spa} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject}/>
    <LinearGradient pointerEvents="none" colors={[theme.colors.mediaScrim, theme.colors.mediaShade, theme.colors.heroMid]} style={StyleSheet.absoluteFillObject}/>
    <View style={styles.destinationCopy}><Text style={soundStyles.kicker}>{item.kicker}</Text><Text style={styles.destinationTitle}>{item.title}</Text><Text style={styles.destinationDescription}>{item.description}</Text></View>
    <View style={styles.arrow}><Feather name="arrow-up-right" size={21} color={theme.colors.scoreAccent}/></View>
  </Pressable>, [navigation.openMood, navigation.openCollections]);
  return <SoundPage player={navigation.player}>
    <FlatList data={destinations} renderItem={renderDestination} keyExtractor={item => item.id} style={soundStyles.scroll} contentContainerStyle={soundStyles.content} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={styles.header}><View style={soundStyles.heading}><Text style={soundStyles.kicker}>OBLIGE · MOOD EDIT</Text><Text accessibilityRole="header" style={soundStyles.title}>{title}</Text><Text style={soundStyles.description}>기분에 맞는 음악과 책, 나만의 컬렉션.</Text></View><AdBannerCarousel banners={advertising.banners} onPreview={advertising.openBanner} embedded/><SoundFavorites library={sound} onOpen={navigation.openCollection}/></View>}
      ListFooterComponent={navigation.player.track ? <Pressable accessibilityRole="button" accessibilityLabel="현재 음악 플레이어와 종료 타이머 열기" onPress={navigation.openPlayer} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Feather name="clock" size={18} color={theme.colors.scoreAccent}/><Text style={soundStyles.secondaryText}>플레이어 · 종료 타이머</Text><Feather name="chevron-right" size={18} color={theme.colors.scoreAccent}/></Pressable> : null}/>
  </SoundPage>;
}
const styles = StyleSheet.create({
  header: { gap: theme.spacing.md, marginBottom: theme.spacing.md },
  destination: { minHeight: theme.layout.soundHeroHeight, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.lg, overflow: 'hidden', backgroundColor: theme.colors.heroMid, justifyContent: 'flex-end', padding: theme.spacing.md },
  destinationCopy: { gap: theme.spacing.xs, paddingRight: theme.spacing.xl },
  destinationTitle: { color: theme.colors.white, fontSize: theme.type.mediaTitle, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  destinationDescription: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  arrow: { position: 'absolute', top: theme.spacing.cardInset, right: theme.spacing.cardInset, width: theme.layout.controlHeight, height: theme.layout.controlHeight, backgroundColor: theme.colors.mediaShade, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' },
});
