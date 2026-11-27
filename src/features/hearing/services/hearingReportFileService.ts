import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { hearingReportLabels, hearingSummaryPrintSize, type HearingReportVariant } from '@/features/hearing/constants/hearingSummaryReport';
export async function exportHearingReport(html: string, variant: HearingReportVariant = 'detailed'): Promise<string> {
  const label = hearingReportLabels[variant];
  const file = await Print.printToFileAsync({ html, ...(variant === 'summary' ? hearingSummaryPrintSize : {}) });
  try {
    if (Platform.OS === 'android') {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) return 'PDF 저장을 취소했습니다.';
      const target = await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri, `oblige-hearing-${variant}-${Date.now()}.pdf`, 'application/pdf');
      const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
      await FileSystem.writeAsStringAsync(target, base64, { encoding: FileSystem.EncodingType.Base64 });
      return `${label}를 선택한 폴더에 저장했습니다.`;
    }
    if (!await Sharing.isAvailableAsync()) throw new Error('이 기기에서는 PDF 저장 공유 메뉴를 사용할 수 없습니다.');
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `${label} 저장` });
    return `${label} 공유 메뉴를 닫았습니다. 파일 앱에서 저장 여부를 확인해 주세요.`;
  } finally { await FileSystem.deleteAsync(file.uri, { idempotent: true }).catch(() => undefined); }
}
