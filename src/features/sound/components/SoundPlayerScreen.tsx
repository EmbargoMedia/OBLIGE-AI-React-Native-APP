import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';
import { WellbeingPlayer } from '@/features/sound/components/WellbeingPlayer';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundPlayerScreenProps { emptyMessage?: string; }
export function SoundPlayerScreen({ emptyMessage = '음악을 선택해 휴식을 시작해 보세요.' }: SoundPlayerScreenProps) {
  const navigation = useSoundNavigation();
  return <SoundPage>{navigation.player.track ? <WellbeingPlayer player={navigation.player} hideBackButton/> : <View style={soundStyles.content}><View style={soundStyles.panel}><Text style={soundStyles.description}>{emptyMessage}</Text><Pressable accessibilityRole="button" onPress={navigation.openCollections} style={({ pressed }) => [soundStyles.primary, pressed ? soundStyles.mainPressed : null]}><Text style={soundStyles.primaryText}>컬렉션에서 음악 고르기</Text></Pressable></View></View>}</SoundPage>;
}
