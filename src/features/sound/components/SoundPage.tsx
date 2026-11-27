import React, { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import type { WellbeingPlaybackValue } from '@/features/sound/hooks/useWellbeingPlayback';
import { SoundMiniPlayer } from '@/features/sound/components/SoundMiniPlayer';

interface SoundPageProps { children: ReactNode; player?: WellbeingPlaybackValue; }
export const SoundPage = memo(function SoundPage({ children, player }: SoundPageProps) {
  // The enclosing tab shell reserves the top safe area and footer bottom inset.
  return <SafeAreaView edges={['left', 'right']} style={styles.screen}>
    <View style={styles.content}>{children}</View>
    {player?.track ? <SoundMiniPlayer player={player}/> : null}
  </SafeAreaView>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden', backgroundColor: theme.colors.transparent },
  content: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' },
});
