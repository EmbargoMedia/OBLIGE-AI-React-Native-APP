import React, { memo } from 'react';
import { Modal, StyleSheet, type ModalProps } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useScreenModal } from '@/core/privacy/hooks/useScreenModal';

interface AppModalProps extends ModalProps {}
// Global entry/consent dialogs use AppModal without depending on a route.
// Each native modal gets its own window's safe-area measurements.
export const AppModal = memo(function AppModal({ children, visible = true, transparent = false, presentationStyle, ...props }: AppModalProps) {
  if (!visible) return null;
  return <Modal animationType="none" statusBarTranslucent supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} {...props} visible transparent={transparent} presentationStyle={presentationStyle ?? (transparent ? 'overFullScreen' : 'fullScreen')}>
    <SafeAreaProvider style={styles.window}>{children}</SafeAreaProvider>
  </Modal>;
});
interface ScreenModalProps extends AppModalProps { onRouteBlur?: () => void; }
// Native Modal lives outside its screen's view hierarchy, so clipping the
// navigator alone cannot hide it. Tie every page-owned modal to route focus.
export const ScreenModal = memo(function ScreenModal({ onRouteBlur, ...props }: ScreenModalProps) {
  const visible = useScreenModal(props.visible ?? true, onRouteBlur ?? props.onRequestClose);
  return <AppModal {...props} animationType="none" visible={visible}/>;
});
const styles = StyleSheet.create({ window: { flex: 1, minHeight: 0, minWidth: 0 } });
