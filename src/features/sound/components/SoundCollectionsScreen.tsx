import React, { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';
import type { WellbeingCollection, WellbeingCollectionId } from '@/features/sound/services/wellbeingService';
import { SoundFavorites } from '@/features/sound/components/SoundFavorites';
import { SoundCollectionCard } from '@/features/sound/components/SoundCollectionCard';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundCollectionsScreenProps { title?: string; }
export function SoundCollectionsScreen({ title = '사운드 컬렉션' }: SoundCollectionsScreenProps) {
  const sound = useWellbeingSound();
  const navigation = useSoundNavigation();
  const onFavorite = useCallback((id: WellbeingCollectionId) => { void sound.toggleFavorite(id); }, [sound.toggleFavorite]);
  const renderCollection = useCallback(({ item }: { item: WellbeingCollection }) => <SoundCollectionCard collection={item} selected={sound.collectionId === item.id} favorite={sound.favoriteIds.includes(item.id)} favoriteDisabled={!sound.favoritesReady || sound.favoritesSaving} onSelect={navigation.openCollection} onFavorite={onFavorite}/>, [sound.collectionId, sound.favoriteIds, sound.favoritesReady, sound.favoritesSaving, navigation.openCollection, onFavorite]);
  return <SoundPage player={navigation.player}>
    <FlatList data={sound.collections} numColumns={theme.layout.soundCollectionColumns} renderItem={renderCollection} keyExtractor={item => item.id} extraData={`${sound.collectionId}:${sound.favoriteIds.join(',')}:${sound.favoritesSaving}:${sound.favoritesReady}`} style={soundStyles.scroll} contentContainerStyle={soundStyles.content} columnWrapperStyle={styles.collectionRow} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={styles.header}><View style={soundStyles.heading}><Text style={soundStyles.kicker}>LUNE · YOUR PRIVATE RETREAT</Text><Text accessibilityRole="header" style={soundStyles.title}>{title}</Text><Text style={soundStyles.description}>리조트의 여유를 담은 음악을 만나보세요.</Text></View><SoundFavorites library={sound} onOpen={navigation.openCollection}/><View style={soundStyles.row}><Text style={soundStyles.section}>모든 컬렉션</Text><Text style={styles.count}>{sound.collections.length}개</Text></View></View>}/>
  </SoundPage>;
}
const styles = StyleSheet.create({
  header: { gap: theme.spacing.md, marginBottom: theme.spacing.md },
  collectionRow: { gap: theme.spacing.cardInset },
  count: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
});
