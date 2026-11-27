// Paper: white editorial covers and full-page text; a matte dark transport strip.
// Reading music is the existing instrumental catalog, never simulated narration.
export type SoundBookReadingMode = 'text' | 'cover';
export type SoundBookReaderPanel = 'none' | 'volume' | 'speed' | 'reading' | 'chapters' | 'bookmarks' | 'search';
export const soundBookMusicRates = [0.75, 1, 1.25, 1.5, 2] as const;
export const soundBookScrollRates = [12, 20, 32] as const;
export function isSoundBookMusicRate(value: number): boolean { return soundBookMusicRates.some(rate => rate === value); }
