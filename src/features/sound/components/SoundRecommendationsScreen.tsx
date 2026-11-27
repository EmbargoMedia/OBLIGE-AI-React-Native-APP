import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';
import { SoundRecommendationPanel } from '@/features/sound/components/SoundRecommendationPanel';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundRecommendationsScreenProps { title?: string; }
export function SoundRecommendationsScreen({ title = '오늘의 AI 선곡' }: SoundRecommendationsScreenProps) {
  const sound = useWellbeingSound();
  const navigation = useSoundNavigation();
  const hasResults = sound.feeling && (sound.recommendations || sound.isRecommending || sound.error);
  return <SoundPage player={navigation.player}><ScrollView style={soundStyles.scroll} contentContainerStyle={soundStyles.content} showsVerticalScrollIndicator={false}>
    <View style={soundStyles.heading}><Text style={soundStyles.kicker}>LUNE · AI MUSIC CURATION</Text><Text accessibilityRole="header" style={soundStyles.title}>{title}</Text><Text style={soundStyles.description}>{sound.feeling ? `${sound.feeling.title} · ${sound.collection?.title ?? '전체 컬렉션'}` : '기분을 선택하고 나만의 선곡을 받아보세요.'}</Text></View>
    {hasResults ? <SoundRecommendationPanel feeling={sound.feeling} collectionTitle={sound.collection?.title} recommendations={sound.recommendations} loading={sound.isRecommending} error={sound.error} onRetry={sound.retry} onPlay={navigation.playRecommendation}/> : <View style={soundStyles.panel}><Feather name="headphones" size={24} color={theme.colors.scoreAccent}/><Text style={soundStyles.description}>아직 추천받은 음악이 없어요.</Text><Pressable accessibilityRole="button" onPress={navigation.openMood} style={({ pressed }) => [soundStyles.primary, pressed ? soundStyles.mainPressed : null]}><Text style={soundStyles.primaryText}>기분 선택하기</Text></Pressable></View>}
    {sound.recommendations && !sound.isRecommending ? <Pressable accessibilityRole="button" accessibilityLabel="현재 기분으로 AI 음악 다시 추천받기" onPress={sound.retry} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Feather name="refresh-cw" size={17} color={theme.colors.scoreAccent}/><Text style={soundStyles.secondaryText}>다시 추천받기</Text></Pressable> : null}
    {hasResults ? <Pressable accessibilityRole="button" accessibilityLabel="기분 선택 페이지로 이동" onPress={navigation.openMood} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Text style={soundStyles.secondaryText}>기분 다시 선택하기</Text><Feather name="chevron-right" size={18} color={theme.colors.scoreAccent}/></Pressable> : null}
  </ScrollView></SoundPage>;
}
