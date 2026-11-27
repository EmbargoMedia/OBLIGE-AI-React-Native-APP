import React, { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { requestMatchedChatContents } from '@/features/consultation/services/healthChatContentService';
import { consultationMessageLimit, getInitialConsultation, requestHealthAdvice, type HealthChatMessage, type HealthChatImage } from '@/features/consultation/services/healthConsultationService';

interface HealthConsultationValue {
  messages: HealthChatMessage[];
  draft: string;
  image: HealthChatImage | null;
  setImage: (image: HealthChatImage | null) => void;
  busy: boolean;
  busyMode: 'advice' | 'media';
  error: string;
  contentError: string;
  setDraft: (value: string) => void;
  send: () => Promise<void>;
  retry: () => Promise<void>;
  retryContents: () => Promise<void>;
}
export const HealthConsultationContext = createContext<HealthConsultationValue | undefined>(undefined);

// Conversations remain in memory; curated public media comes from Supabase.
export function HealthConsultationProvider({ children }: { children: ReactNode }) {
  const { user, localDataVersion } = useAuth();
  const userId = user?.id;
  const currentMemberId = useRef(userId);
  currentMemberId.current = userId;
  const [messages, setMessages] = useState<HealthChatMessage[]>(getInitialConsultation);
  const [draft, setDraftState] = useState('');
  const [image, setImageState] = useState<HealthChatImage | null>(null);
  const imageRef = useRef<HealthChatImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyMode, setBusyMode] = useState<'advice' | 'media'>('media');
  const [error, setError] = useState('');
  const [contentError, setContentError] = useState('');
  const messagesRef = useRef(messages);
  const draftRef = useRef('');
  const busyRef = useRef(false);
  const mounted = useRef(true);
  const requestVersion = useRef(0);
  const sequence = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);
  const retryQuestionRef = useRef<string | null>(null);

  const setDraft = useCallback((value: string) => {
    draftRef.current = value.slice(0, consultationMessageLimit);
    setDraftState(draftRef.current);
  }, []);
  const setImage = useCallback((next: HealthChatImage | null) => {
    imageRef.current = next;
    setImageState(next);
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; requestVersion.current += 1; controllerRef.current?.abort(); };
  }, []);
  const visitorDraft = useRef<{ messages: HealthChatMessage[]; draft: string; image: HealthChatImage | null } | null>(null);
  const previousId = useRef(userId); const cleanupVersion = useRef(localDataVersion);
  useEffect(() => {
    const cleanup = cleanupVersion.current !== localDataVersion; cleanupVersion.current = localDataVersion;
    if (cleanup) visitorDraft.current = null;
    else if (!previousId.current && userId) visitorDraft.current = { messages: messagesRef.current, draft: draftRef.current, image: imageRef.current };
    requestVersion.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    retryQuestionRef.current = null;
    busyRef.current = false;
    const saved = !cleanup && !userId ? visitorDraft.current : null;
    const initial = saved?.messages ?? getInitialConsultation();
    messagesRef.current = initial;
    setMessages(initial);
    setDraft(saved?.draft ?? ''); setImage(saved?.image ?? null); setBusy(false); setError(''); setContentError('');
    previousId.current = userId;
  }, [userId, localDataVersion, setDraft, setImage]);

  const execute = useCallback(async (history: HealthChatMessage[]) => {
    if (!currentMemberId.current) { setError('회원가입 후 로그인해 주세요.'); return; }
    if (busyRef.current) return;
    // Search the actual user turns, including requests already resolved with media.
    const question = [...history].reverse().find(message => message.role === 'user' && !message.media);
    if (!question) return;
    busyRef.current = true;
    retryQuestionRef.current = null;
    setBusy(true); setBusyMode('media'); setError(''); setContentError('');
    const version = ++requestVersion.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 60000);
    const current = () => mounted.current && version === requestVersion.current;
    let stage: 'media' | 'advice' = 'media';

    const commitResponse = (responseKind: 'media' | 'text', replies: HealthChatMessage[]) => {
      if (!current()) return;
      const previous = messagesRef.current;
      const questionIndex = previous.findIndex(message => message.id === question.id);
      if (questionIndex < 0) return;
      const replyIds = new Set(replies.map(reply => reply.id));
      const next: HealthChatMessage[] = [
        ...previous.slice(0, questionIndex),
        { ...previous[questionIndex], responseKind },
        ...replies,
        ...previous.slice(questionIndex + 1).filter(message => !replyIds.has(message.id)),
      ].slice(-80);
      messagesRef.current = next;
      setMessages(next);
    };

    try {
      // Resolve keywords first. Never start Gemini in parallel with media lookup.
      const searchController = new AbortController();
      const abortSearch = () => searchController.abort();
      controller.signal.addEventListener('abort', abortSearch);
      if (controller.signal.aborted) searchController.abort();
      const searchTimeout = setTimeout(abortSearch, 15000);
      const contents = await (async () => {
        try { return await requestMatchedChatContents(question.content, searchController.signal); }
        catch (reason) {
          if (searchController.signal.aborted) throw new Error('건강 콘텐츠를 불러오는 시간이 초과되었습니다. 다시 시도해 주세요.');
          throw reason;
        } finally {
          clearTimeout(searchTimeout);
          controller.signal.removeEventListener('abort', abortSearch);
        }
      })();
      if (!current()) return;
      if (controller.signal.aborted) throw new Error('요청 시간이 초과되었습니다. 다시 시도해 주세요.');
      if (contents.length > 0) {
        const cards = contents.map<HealthChatMessage>(media => ({
          id: `media-${question.id}-${media.id}`, role: 'assistant', content: '', media,
        }));
        commitResponse('media', cards);
        // A media match is a complete response: no commentary or automatic follow-up.
        return;
      }

      // Only a confirmed no-match routes the user's text question to Gemini.
      stage = 'advice';
      setBusyMode('advice');
      const reply = await requestHealthAdvice(history, controller.signal);
      if (!current()) return;
      commitResponse('text', [{ id: `assistant-${question.id}`, role: 'assistant', content: reply }]);
    } catch (reason) {
      if (current()) {
        retryQuestionRef.current = question.id;
        if (stage === 'media') setContentError(getErrorMessage(reason));
        else setError(controller.signal.aborted ? '상담 답변이 지연되고 있습니다. 다시 시도해 주세요.' : getErrorMessage(reason));
      }
      // A lookup failure never triggers an unsolicited AI fallback.
    } finally {
      clearTimeout(timeout);
      if (current()) { busyRef.current = false; controllerRef.current = null; setBusy(false); }
    }
  }, []);

  const send = useCallback(async () => {
    if (!currentMemberId.current) { setError('회원가입 후 로그인해 주세요.'); return; }
    const attachment = imageRef.current;
    const content = draftRef.current.trim() || (attachment ? '첨부한 사진에 대해 건강 관련 정보를 설명해 주세요.' : '');
    if (!content || busyRef.current) return;
    // A media-only turn is complete even without an assistant text bubble.
    let next: HealthChatMessage[] = [...messagesRef.current, {
      id: `user-${Date.now()}-${++sequence.current}`, role: 'user', content,
      ...(attachment ? { image: attachment } : {}),
    }].slice(-80);
    const retained = new Set(next.filter(item => item.image?.base64).slice(-3).map(item => item.id));
    next = next.map(item => item.image && !retained.has(item.id) ? { ...item, image: { uri: item.image.uri } } : item);
    messagesRef.current = next; setMessages(next); setDraft(''); setImage(null);
    await execute(next);
  }, [execute, setDraft, setImage]);
  const retry = useCallback(async () => {
    if (busyRef.current || !retryQuestionRef.current) return;
    const index = messagesRef.current.findIndex(message => message.id === retryQuestionRef.current);
    if (index >= 0) await execute(messagesRef.current.slice(0, index + 1));
  }, [execute]);
  const value = useMemo(() => ({ messages, draft, image, setImage, busy, busyMode, error, contentError, setDraft, send, retry, retryContents: retry }), [messages, draft, image, setImage, busy, busyMode, error, contentError, setDraft, send, retry]);
  return <HealthConsultationContext.Provider value={value}>{children}</HealthConsultationContext.Provider>;
}
