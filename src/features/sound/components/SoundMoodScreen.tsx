import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';
import type { WellbeingFeeling } from '@/features/sound/services/wellbeingService';
import { SoundMoodCard } from '@/features/sound/components/SoundMoodCard';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundMoodScreenProps { title?: string; }
export function SoundMoodScreen({ title = '지금, 어떤 기분인가요?' }: SoundMoodScreenProps) {
  const sound = useWellbeingSound();
  const navigation = useSoundNavigation();
  const renderFeeling = useCallback(({ item }: { item: WellbeingFeeling }) => <SoundMoodCard feeling={item} selected={sound.feelingId === item.id} onSelect={sound.chooseFeeling}/>, [sound.feelingId, sound.chooseFeeling]);
  const disabled = !sound.feeling || sound.isRecommending;
  return <SoundPage player={navigation.player}>
    <FlatList data={sound.feelings} renderItem={renderFeeling} keyExtractor={item => item.id} numColumns={theme.layout.soundFeelingColumns} extraData={sound.feelingId} style={soundStyles.scroll} contentContainerStyle={soundStyles.content} columnWrapperStyle={styles.feelingRow} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={styles.header}><View style={soundStyles.heading}><Text style={soundStyles.kicker}>LUNE · FOR YOUR MOOD</Text><Text accessibilityRole="header" style={soundStyles.title}>{title}</Text><Text style={soundStyles.description}>오늘의 마음에 가까운 기분 하나를 골라 주세요.</Text></View></View>}
      ListFooterComponent={<View style={styles.footer}>
        <LinearGradient colors={[theme.colors.heroEnd, theme.colors.heroMid, theme.colors.heroStart]} style={soundStyles.panel}><Feather name="wind" size={22} color={theme.colors.scoreAccent}/><Text accessibilityLiveRegion="polite" style={soundStyles.description}>{sound.feeling ? sound.feeling.caption : '선택한 마음에 맞춰 AI가 실제 음악 3곡을 선곡해요.'}</Text></LinearGradient>
        <View style={soundStyles.panel}><Text style={soundStyles.section}>추천할 컬렉션</Text><Text accessibilityLiveRegion="polite" style={soundStyles.description}>{sound.collection ? `${sound.collection.title} · ${sound.collectionTracks.length}곡에서 선곡` : '전체 컬렉션에서 선곡해요.'}</Text>
          <View style={soundStyles.row}><Pressable accessibilityRole="button" accessibilityLabel="AI 추천에 사용할 컬렉션 선택 페이지 열기" onPress={navigation.openCollections} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Text style={soundStyles.secondaryText}>{sound.collection ? '컬렉션 변경' : '컬렉션 선택'}</Text><Feather name="chevron-right" size={17} color={theme.colors.scoreAccent}/></Pressable>
            {sound.collection ? <Pressable accessibilityRole="button" accessibilityLabel="컬렉션 선택 해제, 전체에서 선곡" onPress={sound.clearCollection} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Text style={styles.clearText}>선택 해제</Text></Pressable> : null}</View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="AI 맞춤 음악 추천 결과 페이지 열기" accessibilityState={{ disabled }} disabled={disabled} onPress={navigation.requestRecommendations} style={({ pressed }) => [soundStyles.primary, disabled ? soundStyles.disabled : null, pressed ? soundStyles.mainPressed : null]}><Feather name="headphones" size={19} color={theme.colors.scoreAccent}/><Text style={soundStyles.primaryText}>{sound.isRecommending ? '음악을 선곡하고 있어요' : 'AI 맞춤 음악 추천받기'}</Text><Feather name="arrow-right" size={18} color={theme.colors.scoreAccent}/></Pressable>
        {sound.isRecommending ? <Pressable accessibilityRole="button" accessibilityLabel="진행 중인 AI 추천 보기" onPress={navigation.openRecommendations} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Text style={soundStyles.secondaryText}>진행 중인 추천 보기</Text><Feather name="chevron-right" size={18} color={theme.colors.scoreAccent}/></Pressable> : null}
      </View>}/>
  </SoundPage>;
}
const styles = StyleSheet.create({
  header: { marginBottom: theme.spacing.md },
  feelingRow: { gap: theme.spacing.sm },
  footer: { gap: theme.spacing.md, paddingTop: theme.spacing.md },
  clearText: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
});
