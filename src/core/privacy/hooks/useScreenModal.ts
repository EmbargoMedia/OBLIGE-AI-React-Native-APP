import { useEffect, useRef, useState } from 'react';
import { useNavigation } from 'expo-router';
import { canDisplayScreenModal } from '@/core/privacy/services/screenIsolationService';

export function useScreenModal(requested: boolean, onRouteBlur?: () => void) {
  const navigation = useNavigation();
  const [focused, setFocused] = useState(() => navigation.isFocused());
  const [dismissedOnBlur, setDismissedOnBlur] = useState(false);
  const requestedRef = useRef(requested); requestedRef.current = requested;
  const closeRef = useRef(onRouteBlur); closeRef.current = onRouteBlur;
  useEffect(() => { if (!requested) setDismissedOnBlur(false); }, [requested]);
  useEffect(() => {
    const sync = () => setFocused(navigation.isFocused());
    const dismissForBlur = () => {
      setFocused(false);
      if (requestedRef.current) {
        setDismissedOnBlur(true);
        closeRef.current?.();
      }
    };
    const unsubscribeFocus = navigation.addListener('focus', sync);
    const unsubscribeBlur = navigation.addListener('blur', dismissForBlur);
    sync();
    // Unmount is not a second close action. In particular, a video player may
    // already have been released by its owner when the modal unmounts.
    return () => { unsubscribeFocus(); unsubscribeBlur(); };
  }, [navigation]);
  return canDisplayScreenModal(requested, focused && navigation.isFocused(), dismissedOnBlur);
}
