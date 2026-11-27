import { consultationDefaults, type ConsultationMinutes } from '@/features/consultation/constants/consultation';

// UI-only data. These functions never transmit messages, create requests, or authorize payment.
export interface ConsultationPreviewMessage { id: string; text: string; createdAt: string; }
export interface ConsultationPreviewDraft {
  chatText: string; messages: ConsultationPreviewMessage[]; minutes: ConsultationMinutes;
  videoPurpose: string; microphonePreferred: boolean; cameraPreferred: boolean;
}
export const consultationPreviewLimits = { text: 2000, messages: 30 };
export function createConsultationPreviewDraft(minutes: ConsultationMinutes = consultationDefaults.preferred_minutes): ConsultationPreviewDraft {
  return { chatText: '', messages: [], minutes, videoPurpose: '', microphonePreferred: false, cameraPreferred: false };
}
export function createConsultationPreviewMessage(text: string, count: number): ConsultationPreviewMessage {
  const cleaned = text.trim();
  if (!cleaned) throw new Error('미리 볼 메시지를 입력해 주세요.');
  if (cleaned.length > consultationPreviewLimits.text) throw new Error('메시지는 2,000자 이내로 입력해 주세요.');
  if (count >= consultationPreviewLimits.messages) throw new Error('미리보기 메시지는 최대 30개입니다. 화면을 비운 뒤 다시 입력해 주세요.');
  return { id: `${Date.now()}-${count}`, text: cleaned, createdAt: new Date().toISOString() };
}
export function parseConsultationPreviewMinutes(value: string | undefined, fallback: ConsultationMinutes): ConsultationMinutes {
  const parsed = Number(value);
  return [10, 20, 30, 50].includes(parsed) ? parsed as ConsultationMinutes : fallback;
}
