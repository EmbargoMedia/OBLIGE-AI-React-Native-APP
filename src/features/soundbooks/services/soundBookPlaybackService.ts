import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { getWellbeingCollectionTracks, type WellbeingTrack } from '@/features/sound/services/wellbeingService';

export function getSoundBookReadingMusic(book: SoundBook): WellbeingTrack[] {
  return book.format === 'ebook' ? [] : getWellbeingCollectionTracks(book.collectionId);
}
export function isSoundBookReadingMusic(book: SoundBook, track: WellbeingTrack | null): boolean {
  return Boolean(track && getSoundBookReadingMusic(book).some(item => item.id === track.id));
}
