import { useContext } from 'react';
import { SoundBookLibraryContext } from '@/features/soundbooks/contexts/SoundBookLibraryContext';
export function useSoundBookLibrary() {
  const library = useContext(SoundBookLibraryContext);
  if (!library) throw new Error('useSoundBookLibrary must be used within SoundBookLibraryProvider');
  return library;
}
