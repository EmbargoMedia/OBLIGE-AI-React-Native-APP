import { FunctionsHttpError } from '@supabase/supabase-js';
import { getErrorMessage, getSupabaseClient } from '@/core/supabase/supabaseClient';
import type { HealthChatContent } from '@/features/consultation/services/healthChatContentService';

export interface HealthChatImage {
  uri: string;
  base64?: string;
}

export interface HealthChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  image?: HealthChatImage;
  media?: HealthChatContent;
  // A media-only request is resolved without an AI conversation turn.
  responseKind?: 'media' | 'text';
}

// Media cards and the keywords that produced them never enter Gemini's text history.
export function getTextConversation(messages: HealthChatMessage[]): HealthChatMessage[] {
  return messages.filter(message => !message.media && message.responseKind !== 'media' && Boolean(message.content.trim()));
}

export const consultationGreeting = '안녕하세요. 무엇을 도와 드릴까요?';
export const consultationMessageLimit = 2000;

export function getInitialConsultation(): HealthChatMessage[] {
  return [{ id: 'welcome', role: 'assistant', content: consultationGreeting }];
}

export async function requestHealthAdvice(messages: HealthChatMessage[], signal: AbortSignal): Promise<string> {
  // Keep recent context bounded so long conversations remain within request limits.
  const recent = getTextConversation(messages).slice(-24);
  const imageIds = new Set(recent.filter(item => item.image?.base64).slice(-3).map(item => item.id));
  const history = recent.map(({ id, role, content, image }) => ({
    role,
    content: content.slice(0, role === 'user' ? consultationMessageLimit : 10000),
    ...(role === 'user' && image?.base64 && imageIds.has(id) ? { image: image.base64 } : {}),
  }));
  let characters = history.reduce((sum, item) => sum + item.content.length, 0);
  while (characters > 30000 && history.length > 1) {
    characters -= history.shift()?.content.length ?? 0;
  }
  const { data, error } = await getSupabaseClient().functions.invoke('health-consultation', {
    body: { messages: history },
    signal,
  });
  if (error) {
    let message = getErrorMessage(error);
    if (error instanceof FunctionsHttpError) {
      try {
        const text = await error.context.text();
        try { message = JSON.parse(text).error || text || message; }
        catch { message = text || message; }
      } catch { /* Preserve the original error when the response cannot be read. */ }
    }
    throw new Error(message);
  }
  if (typeof data?.reply !== 'string' || !data.reply.trim()) {
    throw new Error('상담 답변을 받지 못했습니다. 다시 시도해 주세요.');
  }
  return data.reply.trim();
}
