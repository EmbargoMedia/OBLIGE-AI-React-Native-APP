import React, { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { createExpertBookingDraft, getExpertBookingQuote, isExpertBookingTimeValid, type ExpertBookingDraft, type ExpertBookingSelection } from '@/features/consultation/services/expertBookingPreviewService';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

interface PreviewState { owner: string; version: number; drafts: Record<string, ExpertBookingDraft>; selection: ExpertBookingSelection | null; }
interface ExpertBookingPreviewValue {
  drafts: Record<string, ExpertBookingDraft>;
  selection: ExpertBookingSelection | null;
  updateDraft: (id: string, patch: Partial<ExpertBookingDraft>) => void;
  selectExpert: (expert: ConsultationExpert, category: ConsultationCategory | undefined, draft: ExpertBookingDraft) => boolean;
  clearSelection: () => void;
}
export const ExpertBookingPreviewContext = createContext<ExpertBookingPreviewValue | undefined>(undefined);
export function ExpertBookingPreviewProvider({ children }: { children: ReactNode }) {
  const { user, localDataVersion } = useAuth();
  const owner = user?.id ?? 'guest';
  const [state, setState] = useState<PreviewState>({ owner, version: localDataVersion, drafts: {}, selection: null });
  useEffect(() => {
    setState(current => current.owner === owner && current.version === localDataVersion ? current : { owner, version: localDataVersion, drafts: {}, selection: null });
  }, [owner, localDataVersion]);
  const updateDraft = useCallback((id: string, patch: Partial<ExpertBookingDraft>) => {
    if (!id) return;
    setState(current => {
      const base: PreviewState = current.owner === owner && current.version === localDataVersion ? current : { owner, version: localDataVersion, drafts: {}, selection: null };
      const draft = { ...(base.drafts[id] ?? createExpertBookingDraft()), ...patch };
      const quote = base.selection?.expert.id === id ? getExpertBookingQuote(base.selection.expert, base.selection.category, draft) : null;
      return { ...base, drafts: { ...base.drafts, [id]: draft }, selection: base.selection?.expert.id === id ? quote ? { ...base.selection, draft: { ...draft }, quote } : null : base.selection };
    });
  }, [owner, localDataVersion]);
  const selectExpert = useCallback((expert: ConsultationExpert, category: ConsultationCategory | undefined, draft: ExpertBookingDraft): boolean => {
    const quote = getExpertBookingQuote(expert, category, draft);
    if (!quote || !isExpertBookingTimeValid(draft)) return false;
    setState(current => ({ owner, version: localDataVersion, drafts: { ...(current.owner === owner && current.version === localDataVersion ? current.drafts : {}), [expert.id]: { ...draft } }, selection: { expert: { ...expert }, category: category ? { ...category } : undefined, draft: { ...draft }, quote } }));
    return true;
  }, [owner, localDataVersion]);
  const clearSelection = useCallback(() => setState(current => ({ ...current, selection: null })), []);
  // Do not show a previous account's preview even during the effect reset.
  const visible = state.owner === owner && state.version === localDataVersion;
  const value = useMemo(() => ({ drafts: visible ? state.drafts : {}, selection: visible ? state.selection : null, updateDraft, selectExpert, clearSelection }), [state, visible, updateDraft, selectExpert, clearSelection]);
  return <ExpertBookingPreviewContext.Provider value={value}>{children}</ExpertBookingPreviewContext.Provider>;
}
