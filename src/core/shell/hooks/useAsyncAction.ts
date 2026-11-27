import { useCallback, useRef, useState } from 'react';
import { useAlert } from '@/shared/hooks/useAlert';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useAsyncAction() {
  const { showAlert } = useAlert();
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const run = useCallback(async (action: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
    if (locked.current) return false;
    locked.current = true; setBusy(true);
    try { await action(); if (successMessage) showAlert({ title: '완료', message: successMessage }); return true; }
    catch (error) { showAlert({ title: '확인해 주세요', message: getErrorMessage(error) }); return false; }
    finally { locked.current = false; setBusy(false); }
  }, [showAlert]);
  return { busy, run };
}
