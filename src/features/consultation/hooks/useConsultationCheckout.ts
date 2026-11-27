import { useLocalSearchParams } from 'expo-router';
import { useExpertSessionScreen } from '@/features/consultation/hooks/useExpertSessionScreen';
import type { ConsultationMode } from '@/features/consultation/constants/consultation';

export function useConsultationCheckout() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: ConsultationMode = params.mode === 'video' ? 'video' : 'chat';
  const session = useExpertSessionScreen(mode);
  return { ...session, minutes: session.draft.minutes, back: session.openProfile, openPreview: mode === 'chat' ? session.openChat : session.openVideoSettings };
}
