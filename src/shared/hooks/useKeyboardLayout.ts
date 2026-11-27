import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';

// KeyboardAvoidingView uses window coordinates, not its nested layout coordinates.
export function useKeyboardLayout() {
  const screenRef = useRef<View>(null);
  const frame = useRef<number | null>(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const onLayout = useCallback(() => {
    if (Platform.OS === 'web') return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      screenRef.current?.measureInWindow((_x, y) => {
        if (Number.isFinite(y)) setKeyboardOffset(Math.max(0, y));
      });
    });
  }, []);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  return { screenRef, onLayout, keyboardOffset };
}
