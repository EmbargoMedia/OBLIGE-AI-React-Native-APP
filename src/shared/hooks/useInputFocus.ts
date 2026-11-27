import { useCallback, useState } from 'react';
import type { NativeSyntheticEvent, TextInputFocusEventData } from 'react-native';
type FocusEvent = NativeSyntheticEvent<TextInputFocusEventData>;
export function useInputFocus(onFocus?: (event: FocusEvent) => void, onBlur?: (event: FocusEvent) => void) {
  const [focused, setFocused] = useState(false);
  const handleFocus = useCallback((event: FocusEvent) => { setFocused(true); onFocus?.(event); }, [onFocus]);
  const handleBlur = useCallback((event: FocusEvent) => { setFocused(false); onBlur?.(event); }, [onBlur]);
  return { focused, handleFocus, handleBlur };
}
