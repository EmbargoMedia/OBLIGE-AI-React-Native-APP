import { soundBooks } from '@/features/soundbooks/constants/soundBooks';
import { bibleBookId } from '@/features/soundbooks/constants/bibleReading';
import { soundBookMusicRates, soundBookScrollRates, isSoundBookMusicRate } from '@/features/soundbooks/constants/soundBookReader';
import { getSoundBookReadingMusic, isSoundBookReadingMusic } from '@/features/soundbooks/services/soundBookPlaybackService';

function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runSoundBookReadingChecks(): void {
  check(soundBookMusicRates.join('|') === '0.75|1|1.25|1.5|2', 'All five music playback rates must be offered.');
  check(!isSoundBookMusicRate(0) && !isSoundBookMusicRate(NaN) && !isSoundBookMusicRate(3), 'Unsupported playback rates must be rejected.');
  check(soundBookScrollRates.every(rate => rate > 0) && soundBookScrollRates[0] < soundBookScrollRates[1] && soundBookScrollRates[1] < soundBookScrollRates[2], 'Reading scroll speed must be independent from music playback speed.');
  const bible = soundBooks.find(book => book.id === bibleBookId);
  check(Boolean(bible && bible.format === 'ebook' && getSoundBookReadingMusic(bible).length === 0), 'Bible reading must never expose simulated narration or background music transport.');
  for (const book of soundBooks) {
    const tracks = getSoundBookReadingMusic(book);
    if (book.format === 'ebook') {
      check(tracks.length === 0 && !isSoundBookReadingMusic(book, null), 'General reading samples must not supply simulated narration or a music queue.');
      continue;
    }
    check(tracks.length > 0, 'Music reading books must connect to existing playable music, not mock narration.');
    check(tracks.every(track => track.uri.startsWith('https://')), 'Music must use the actual catalog audio URLs.');
    check(tracks.every(track => isSoundBookReadingMusic(book, track)), 'The book transport must recognize its real music queue.');
    check(!isSoundBookReadingMusic(book, null), 'A paused empty player must not be mistaken for a reading music queue.');
  }
}
