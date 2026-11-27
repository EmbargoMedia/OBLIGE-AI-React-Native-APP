import React from 'react';
import { usePathname } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { AppModal } from '@/core/shell/components/AppModal';
import { PasswordResetScreen } from '@/core/auth/components/PasswordResetScreen';
interface PasswordRecoveryOverlayProps {}
export function PasswordRecoveryOverlay(_props: PasswordRecoveryOverlayProps) {
  const auth = useAuth(); const path = usePathname();
  // UI only, not an AuthRouter: callbacks never navigate or mutate auth directly.
  if (!auth.recoveryRequired || path === '/password-reset') return null;
  return <AppModal visible animationType="fade" onRequestClose={() => undefined}><PasswordResetScreen fullScreen/></AppModal>;
}
