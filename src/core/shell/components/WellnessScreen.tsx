import React, { memo, type ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { HearingBackground } from '@/shared/layout/HearingBackground';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
interface WellnessScreenProps { children: ReactNode; }
export const WellnessScreen = memo(function WellnessScreen({ children }: WellnessScreenProps) {
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={s.screen}><HearingBackground/><KeyboardScreen>{children}</KeyboardScreen></SafeAreaView>;
});
