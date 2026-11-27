import { useEffect, useMemo, useState, useCallback } from 'react';
import { translateCommunityContent, type TranslationRef, type TranslatedFields } from '@/features/community/services/communityTranslationService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useCommunityTranslation(refs: TranslationRef[], language: string) {
  const signature = JSON.stringify(refs);
  const requestKey = `${language}:${signature}`;
  const [result, setResult] = useState<{ key: string; fields: Record<string, TranslatedFields> }>({ key: '', fields: {} });
  const [pendingKey, setPendingKey] = useState('');
  const [failure, setFailure] = useState({ key: '', message: '' });
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (language === 'original' || signature === '[]') { setPendingKey(''); return; }
    let active = true;
    const timer = setTimeout(() => {
      setPendingKey(requestKey); setFailure({ key: '', message: '' });
      void translateCommunityContent(JSON.parse(signature), language, () => !active).then(fields => { if (active) setResult({ key: requestKey, fields }); }).catch(reason => { if (active) setFailure({ key: requestKey, message: getErrorMessage(reason) }); }).finally(() => { if (active) setPendingKey(''); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [signature, language, requestKey, revision]);
  const fields = useMemo(() => result.key === requestKey && language !== 'original' ? result.fields : {}, [result, requestKey, language]);
  return { fields, loading: pendingKey === requestKey, error: failure.key === requestKey ? failure.message : '', retry };
}
