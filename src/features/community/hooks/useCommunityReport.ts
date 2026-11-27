import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { preReleaseUiAccess } from '@/core/config/config';
import { useAlert } from '@/shared/hooks/useAlert';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { reportTargetKey, type ReportTarget, type ReportReason } from '@/features/community/services/communityReportService';
import type { Post } from '@/features/community/services/communityService';
export function useCommunityReport() {
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const { reportedKeys, reportPost } = useCommunity();
  const [target, setTarget] = useState<ReportTarget | null>(null);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [alreadyReported, setAlreadyReported] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(true);
  const currentUser = useRef(user?.id); currentUser.current = user?.id;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setTarget(null); setReason(''); setDetails(''); setError(''); setSuccess(false); }, [user?.id]);
  const isReported = useCallback((post: Post) => reportedKeys.includes(reportTargetKey({ id: post.id, isSample: Boolean(post.is_sample) })), [reportedKeys]);
  const open = useCallback((post: Post) => {
    if (!user && !preReleaseUiAccess) { showAlert({ title: '계정 연결 필요', message: '게시물 신고는 기존 계정이 연결된 경우 사용할 수 있습니다. 공개 콘텐츠는 계속 둘러볼 수 있습니다.' }); return; }
    const next = { id: post.id, title: post.title, isSample: Boolean(post.is_sample) };
    const submitted = reportedKeys.includes(reportTargetKey(next));
    setTarget(next); setReason(''); setDetails(''); setError(''); setSuccess(submitted); setAlreadyReported(submitted);
  }, [user, reportedKeys, showAlert]);
  const close = useCallback(() => { if (!locked.current) setTarget(null); }, []);
  const changeReason = useCallback((value: ReportReason) => { if (!locked.current) { setReason(value); setError(''); } }, []);
  const changeDetails = useCallback((value: string) => { if (!locked.current) { setDetails(value); setError(''); } }, []);
  const submit = useCallback(async () => {
    if (locked.current || !target || success) return;
    if (!reason) { setError('신고 사유를 선택해 주세요.'); return; }
    if (!user) { setError('신고 화면은 로그인 없이 볼 수 있습니다. 실제 신고 접수는 로그인 후 가능합니다. 현재 신고는 제출되지 않았습니다.'); return; }
    const submittedBy = user.id;
    locked.current = true; setBusy(true); setError('');
    try {
      const result = await reportPost(target, reason, details);
      if (mounted.current && currentUser.current === submittedBy) { setSuccess(true); setAlreadyReported(result.alreadyReported); }
    } catch (failure) { if (mounted.current && currentUser.current === submittedBy) setError(getErrorMessage(failure)); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  }, [target, reason, details, user, success, reportPost]);
  return { target, reason, details, busy, error, success, alreadyReported, isReported, open, close, changeReason, changeDetails, submit };
}
