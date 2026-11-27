import React, { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { AppHeader } from '@/core/shell/components/AppHeader';
import { ModalNavigation } from '@/core/shell/components/ModalNavigation';

interface ModalScreenProps { children: ReactNode; onClose: () => void; }
export const ModalScreen = memo(function ModalScreen({ children, onClose }: ModalScreenProps) {
  return <ScreenModal visible animationType="none" presentationStyle="fullScreen" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={onClose}>
    <View style={styles.canvas}>
      <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} locations={[0, 0.72, 1]} style={styles.panel}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
          <AppHeader beforeNavigate={onClose}/>
          <View style={styles.content}>{children}</View>
          <ModalNavigation onClose={onClose}/>
        </SafeAreaView>
      </LinearGradient>
    </View>
  </ScreenModal>;
});
const styles = StyleSheet.create({
  canvas: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background, alignItems: 'center' },
  panel: { flex: 1, minHeight: 0, width: '100%', maxWidth: theme.layout.homeMaxWidth, overflow: 'hidden' },
  safe: { flex: 1, minHeight: 0, minWidth: 0 },
  content: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' },
});
