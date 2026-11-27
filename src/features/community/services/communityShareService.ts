import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { publicShareBaseUrl } from '@/core/config/config';
import { safeOpenURL } from '@/features/communication/services/communicationLinkingService';
import { shareViaKakao, shareViaNaver } from '@/features/communication/services/communicationService';
export type SharePlatform = 'kakao' | 'naver' | 'threads' | 'twitter' | 'facebook' | 'copy';
export interface ShareContent { title: string; text: string; kind: 'post' | 'article'; id: string; slug?: string; }
export function getCommunityShareUrl(content: ShareContent): string {
  const base = publicShareBaseUrl.trim().replace(/\/$/, '');
  if (!/^https:\/\//i.test(base)) return '';
  return content.kind === 'article' ? `${base}/article?slug=${encodeURIComponent(content.slug ?? '')}&id=${encodeURIComponent(content.id)}` : `${base}/community?postId=${encodeURIComponent(content.id)}`;
}
export async function openCommunitySource(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url)) throw new Error('올바른 웹 출처 주소가 아닙니다.');
  const opened = await safeOpenURL(url);
  if (!opened) throw new Error('외부 출처 주소를 열 수 없습니다. 기기의 브라우저 설정을 확인해 주세요.');
}
export async function shareCommunityContent(content: ShareContent, platform: SharePlatform): Promise<string> {
  const url = getCommunityShareUrl(content);
  const body = `${content.title}\n\n${content.text}`;
  const fullText = `${body}${url ? `\n\n${url}` : ''}`;
  if (platform === 'copy') { await Clipboard.setStringAsync(fullText); return url ? '콘텐츠와 링크를 복사했습니다.' : '콘텐츠를 복사했습니다. 공개 주소 설정 후 링크도 함께 복사됩니다.'; }
  if (platform === 'kakao') { return (await shareViaKakao({ title: content.title, text: body, shareUrl: url || undefined })).message; }
  if (platform === 'naver' && url) { return (await shareViaNaver({ title: content.title, text: body, shareUrl: url })).message; }
  let target = '';
  if (platform === 'threads') target = `https://www.threads.com/intent/post?text=${encodeURIComponent(url ? content.title : `${content.title}\n${content.text.slice(0, 350)}`)}${url ? `&url=${encodeURIComponent(url)}` : ''}`;
  if (platform === 'twitter') target = `https://twitter.com/intent/tweet?text=${encodeURIComponent(url ? content.title : `${content.title}\n${content.text.slice(0, 160)}`)}${url ? `&url=${encodeURIComponent(url)}` : ''}`;
  if (url && platform === 'facebook') target = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  if (target && (await safeOpenURL(target))) { return ''; }
  if (Platform.OS !== 'web') {
    const result = await Share.share({ title: content.title, message: fullText }, { dialogTitle: '콘텐츠 공유' });
    return result.action === Share.dismissedAction ? '' : '공유 메뉴를 열었습니다. 원하는 앱을 선택해 주세요.';
  }
  await Clipboard.setStringAsync(fullText);
  return '콘텐츠를 복사했습니다. 원하는 소셜 앱에 붙여넣어 공유하세요. 링크 공유는 공개 앱 주소 설정 후 사용할 수 있습니다.';
}
