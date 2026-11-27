import React, { memo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { sharedStyles } from '@/shared/theme/styles';
import { useKeyboardLayout } from '@/shared/hooks/useKeyboardLayout';

interface KeyboardScreenProps { children: ReactNode; }
export const KeyboardScreen = memo(function KeyboardScreen({ children }: KeyboardScreenProps) {
  const layout = useKeyboardLayout();
  return <View ref={layout.screenRef} onLayout={layout.onLayout} style={sharedStyles.screen}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} enabled={Platform.OS === 'ios'} keyboardVerticalOffset={layout.keyboardOffset} style={sharedStyles.screen}>
      {children}
    </KeyboardAvoidingView>
  </View>;
});
