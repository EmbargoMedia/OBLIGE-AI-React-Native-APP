import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { type SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { createSoundBookHtml } from '@/features/soundbooks/services/soundBookService';

function pdfPath(book: SoundBook): string {
  if (!FileSystem.documentDirectory) throw new Error('이 기기에서 책 저장 공간을 사용할 수 없습니다.');
  return `${FileSystem.documentDirectory}soundbooks/${book.id}-v1.pdf`;
}
export async function ensureSoundBookPdf(book: SoundBook): Promise<void> {
  const path = pdfPath(book);
  const info = await FileSystem.getInfoAsync(path);
  if (info.exists) return;
  await FileSystem.makeDirectoryAsync(`${FileSystem.documentDirectory}soundbooks/`, { intermediates: true });
  const file = await Print.printToFileAsync({ html: createSoundBookHtml(book), width: 595, height: 842 });
  try { await FileSystem.copyAsync({ from: file.uri, to: path }); }
  finally { await FileSystem.deleteAsync(file.uri, { idempotent: true }).catch(() => undefined); }
}
export async function previewSoundBookPdf(book: SoundBook): Promise<string> {
  await ensureSoundBookPdf(book);
  await Print.printAsync({ uri: pdfPath(book) });
  return '기기의 PDF · 인쇄 미리보기를 닫았습니다.';
}
export async function exportSoundBookPdf(book: SoundBook): Promise<string> {
  await ensureSoundBookPdf(book);
  if (!await Sharing.isAvailableAsync()) throw new Error('이 기기는 파일 공유를 지원하지 않습니다. PDF 보기에서 인쇄 옵션을 확인해 주세요.');
  await Sharing.shareAsync(pdfPath(book), { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${book.title} · PDF 내보내기` });
  return 'PDF 공유 메뉴를 닫았습니다. 선택한 앱에서 저장 여부를 확인해 주세요.';
}
export async function removeSoundBookPdf(book: SoundBook): Promise<void> { await FileSystem.deleteAsync(pdfPath(book), { idempotent: true }); }
