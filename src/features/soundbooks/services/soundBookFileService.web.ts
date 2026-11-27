import * as Print from 'expo-print';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { createSoundBookHtml } from '@/features/soundbooks/services/soundBookService';

// Browser print preview preserves Korean text and uses the same content as the in-app reader.
// The saved device library retains the bundled book and reading position, not a fabricated PDF path.
export async function ensureSoundBookPdf(_book: SoundBook): Promise<void> { return; }
export async function previewSoundBookPdf(book: SoundBook): Promise<string> {
  await Print.printAsync({ html: createSoundBookHtml(book) });
  return '브라우저 PDF · 인쇄 미리보기에서 대상 ‘PDF로 저장’을 선택할 수 있습니다.';
}
export async function exportSoundBookPdf(book: SoundBook): Promise<string> {
  await Print.printAsync({ html: createSoundBookHtml(book) });
  return '인쇄 대상 ‘PDF로 저장’을 선택하세요. 실제 파일 저장 여부는 브라우저에서 확인해 주세요.';
}
export async function removeSoundBookPdf(_book: SoundBook): Promise<void> { return; }
