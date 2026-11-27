import { useEffect, useRef } from 'react';
import { Animated, AccessibilityInfo } from 'react-native';
export function useBrandEntrance(onComplete: () => void) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    let animation: Animated.CompositeAnimation | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    opacity.setValue(1);
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then(reduced => {
      if (!active) return;
      timer = setTimeout(() => {
        animation = Animated.timing(opacity, { toValue: 0, duration: reduced ? 0 : 280, useNativeDriver: true });
        animation.start(({ finished }) => { if (active && finished) onComplete(); });
      }, 450);
    });
    return () => { active = false; if (timer) clearTimeout(timer); animation?.stop(); };
  }, [opacity, onComplete]);
  return { opacity };
}
