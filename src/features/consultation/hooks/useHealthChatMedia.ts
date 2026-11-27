import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { createChatOrientationSession } from '@/features/consultation/services/chatOrientationService';

export function useHealthChatMedia(allowPlayback: boolean) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [imageAttempt, setImageAttempt] = useState(0);
  const [orientationError, setOrientationError] = useState('');
  const [startSeconds, setStartSeconds] = useState(0);
  const position = useRef(0);
  useEffect(() => { if (!allowPlayback) setStartSeconds(position.current); }, [allowPlayback]);
  const orientation = useRef<ReturnType<typeof createChatOrientationSession> | null>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; orientation.current?.restore(); }; }, []);
  useFocusEffect(useCallback(() => () => { setViewerOpen(false); orientation.current?.restore(); orientation.current = null; }, []));
  useEffect(() => {
    if (!viewerOpen) return;
    const session = createChatOrientationSession();
    orientation.current = session;
    return () => { session.restore(); if (orientation.current === session) orientation.current = null; };
  }, [viewerOpen]);
  const onTime = useCallback((seconds: number) => { position.current = seconds; }, []);
  const openViewer = useCallback(() => { setStartSeconds(position.current); setZoom(1); setOrientationError(''); setViewerOpen(true); }, []);
  const closeViewer = useCallback(() => { setStartSeconds(position.current); setViewerOpen(false); }, []);
  const rotate = useCallback(async () => {
    setOrientationError('');
    try { await orientation.current?.rotate(); }
    catch { if (alive.current) setOrientationError('화면 회전을 지원하지 않는 환경입니다. 기기의 회전 잠금을 확인해 주세요.'); }
  }, []);
  const zoomIn = useCallback(() => setZoom(value => Math.min(3, value + 0.5)), []);
  const zoomOut = useCallback(() => setZoom(value => Math.max(1, value - 0.5)), []);
  const failImage = useCallback(() => setImageError(true), []);
  const retryImage = useCallback(() => { setImageError(false); setImageAttempt(value => value + 1); }, []);
  return { viewerOpen, zoom, imageError, imageAttempt, orientationError, startSeconds, onTime, openViewer, closeViewer, rotate, zoomIn, zoomOut, failImage, retryImage };
}
