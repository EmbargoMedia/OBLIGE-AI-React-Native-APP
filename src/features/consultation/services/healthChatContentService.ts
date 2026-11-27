import { getErrorMessage, getSupabaseClient } from '@/core/supabase/supabaseClient';

export interface HealthChatContent {
  id: string;
  title: string;
  mediaType: 'youtube' | 'image';
  videoId?: string;
  imageUrl?: string;
  autoplay: boolean;
}

export function normalizeYouTubeId(value: string): string | null {
  const text = value.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return text;
  const match = text.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)/);
  return match?.[1] ?? null;
}

function resolveContentImage(path: string): string {
  const value = path.trim();
  if (/^https:\/\/[^\s]+$/i.test(value)) return value;
  const relative = value.replace(/^health-chat-images\//, '');
  if (!relative || relative.startsWith('/') || relative.includes('..') || relative.includes('://')) {
    throw new Error('이미지 경로를 확인해 주세요. health-chat-images 저장소의 파일 경로가 필요합니다.');
  }
  return getSupabaseClient().storage.from('health-chat-images').getPublicUrl(relative).data.publicUrl;
}

export async function requestMatchedChatContents(query: string, signal: AbortSignal): Promise<HealthChatContent[]> {
  const { data, error } = await getSupabaseClient().rpc('match_health_chat_contents', { query_text: query.trim().slice(0, 2000) }).abortSignal(signal);
  if (error) throw new Error(getErrorMessage(error));
  if (!Array.isArray(data)) throw new Error('건강 콘텐츠 응답을 확인해 주세요.');
  return data.slice(0, 6).map(row => {
    if (typeof row.id !== 'string' || typeof row.title !== 'string') throw new Error('건강 콘텐츠의 ID와 제목을 확인해 주세요.');
    if (row.media_type === 'youtube') {
      const videoId = normalizeYouTubeId(String(row.youtube_video_id ?? ''));
      if (!videoId) throw new Error('YouTube 영상 ID는 11자리로 등록해 주세요.');
      return { id: row.id, title: row.title, mediaType: 'youtube' as const, videoId, autoplay: row.autoplay === true };
    }
    if (row.media_type !== 'image' || typeof row.image_path !== 'string') throw new Error('건강 콘텐츠의 미디어 설정을 확인해 주세요.');
    return { id: row.id, title: row.title, mediaType: 'image' as const, imageUrl: resolveContentImage(row.image_path), autoplay: false };
  });
}
