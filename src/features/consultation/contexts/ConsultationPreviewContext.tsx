import React, { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { createConsultationPreviewDraft, createConsultationPreviewMessage, type ConsultationPreviewDraft } from '@/features/consultation/services/consultationPreviewService';
import type { ConsultationMinutes } from '@/features/consultation/constants/consultation';

type PreviewPatch = Partial<Omit<ConsultationPreviewDraft, 'messages'>>;
interface ConsultationPreviewValue {
  drafts: Record<string, ConsultationPreviewDraft>;
  updateDraft: (id: string, patch: PreviewPatch, minutes: ConsultationMinutes) => void;
  addMessage: (id: string, minutes: ConsultationMinutes) => void;
  clearMessages: (id: string, minutes: ConsultationMinutes) => void;
}
export const ConsultationPreviewContext = createContext<ConsultationPreviewValue | undefined>(undefined);
export function ConsultationPreviewProvider({ children }: { children: ReactNode }) {
  const { user, localDataVersion } = useAuth();
  const [drafts, setDrafts] = useState<Record<string, ConsultationPreviewDraft>>({});
  const draftRef = useRef<Record<string, ConsultationPreviewDraft>>({});
  const visitorDrafts = useRef<Record<string, ConsultationPreviewDraft>>({});
  const previousId = useRef(user?.id); const cleanupVersion = useRef(localDataVersion);
  useEffect(() => {
    const cleanup = cleanupVersion.current !== localDataVersion; cleanupVersion.current = localDataVersion;
    if (cleanup) visitorDrafts.current = {};
    else if (!previousId.current && user?.id) visitorDrafts.current = draftRef.current;
    draftRef.current = !cleanup && !user?.id ? visitorDrafts.current : {};
    setDrafts(draftRef.current); previousId.current = user?.id;
  }, [user?.id, localDataVersion]);
  const updateDraft = useCallback((id: string, patch: PreviewPatch, minutes: ConsultationMinutes) => {
    if (!id) return;
    const current = draftRef.current[id] ?? createConsultationPreviewDraft(minutes);
    draftRef.current = { ...draftRef.current, [id]: { ...current, ...patch } };
    setDrafts(draftRef.current);
  }, []);
  const addMessage = useCallback((id: string, minutes: ConsultationMinutes) => {
    if (!id) return;
    const current = draftRef.current[id] ?? createConsultationPreviewDraft(minutes);
    const message = createConsultationPreviewMessage(current.chatText, current.messages.length);
    draftRef.current = { ...draftRef.current, [id]: { ...current, chatText: '', messages: [...current.messages, message] } };
    setDrafts(draftRef.current);
  }, []);
  const clearMessages = useCallback((id: string, minutes: ConsultationMinutes) => {
    if (!id) return;
    const current = draftRef.current[id] ?? createConsultationPreviewDraft(minutes);
    draftRef.current = { ...draftRef.current, [id]: { ...current, chatText: '', messages: [] } };
    setDrafts(draftRef.current);
  }, []);
  const value = useMemo(() => ({ drafts, updateDraft, addMessage, clearMessages }), [drafts, updateDraft, addMessage, clearMessages]);
  return <ConsultationPreviewContext.Provider value={value}>{children}</ConsultationPreviewContext.Provider>;
}
