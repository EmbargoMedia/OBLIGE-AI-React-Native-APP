import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { canDisplayScreen } from '@/core/privacy/services/screenIsolationService';

export interface ScreenFocusNavigation {
  isFocused: () => boolean;
  addListener: (event: 'focus' | 'blur', listener: () => void) => () => void;
}
export function useScreenVisibility(navigation: ScreenFocusNavigation) {
  const [focused, setFocused] = useState(() => navigation.isFocused());
  useEffect(() => {
    const sync = () => setFocused(navigation.isFocused());
    const onBlur = () => { setFocused(false); Keyboard.dismiss(); };
    const unsubscribeFocus = navigation.addListener('focus', sync);
    const unsubscribeBlur = navigation.addListener('blur', onBlur);
    sync();
    return () => { unsubscribeFocus(); unsubscribeBlur(); };
  }, [navigation]);
  return canDisplayScreen(focused, navigation.isFocused());
}
