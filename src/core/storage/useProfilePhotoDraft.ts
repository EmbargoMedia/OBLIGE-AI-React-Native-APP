import { useContext } from 'react';
import { ProfilePhotoDraftContext } from '@/core/storage/ProfilePhotoDraftContext';
export function useProfilePhotoDraft() {
  const context = useContext(ProfilePhotoDraftContext);
  if (!context) throw new Error('useProfilePhotoDraft must be used within ProfilePhotoDraftProvider');
  return context;
}
