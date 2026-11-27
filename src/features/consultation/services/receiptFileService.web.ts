// The web receipt hook opens a server-signed download URL directly.
// Keep native file-system and sharing dependencies out of web/SSR bundles.
export async function saveNativeReceipt(_url: string, _filename: string): Promise<'saved' | 'shared' | 'cancelled'> {
  throw new Error('웹에서는 영수증 PDF 저장 버튼으로 브라우저 다운로드를 이용해 주세요.');
}
