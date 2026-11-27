import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type BenefitCategory, type WelfareBenefit } from '@/features/care/constants/careLounge';
import { filterWelfareBenefits, openWelfareSource } from '@/features/care/services/careLoungeService';
export function useWelfareSupport() {
  const [category, setCategory] = useState<BenefitCategory>('all'); const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null); const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState(''); const mounted = useRef(true); const lock = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const benefits = useMemo(() => filterWelfareBenefits(category, query), [category, query]);
  const toggleBenefit = useCallback((id: string) => { setExpandedId(previous => previous === id ? null : id); setError(''); }, []);
  const changeCategory = useCallback((value: BenefitCategory) => { setCategory(value); setExpandedId(null); setError(''); }, []);
  const openSource = useCallback(async (benefit: WelfareBenefit) => {
    if (lock.current) return; lock.current = true; setOpeningId(benefit.id); setError('');
    try { await openWelfareSource(benefit.sourceUrl); }
    catch { if (mounted.current) setError('공식 안내를 열지 못했습니다. 네트워크를 확인한 뒤 다시 시도해 주세요.'); }
    finally { lock.current = false; if (mounted.current) setOpeningId(null); }
  }, []);
  const reset = useCallback(() => { setCategory('all'); setQuery(''); setExpandedId(null); setError(''); }, []);
  return { category, changeCategory, query, setQuery, benefits, expandedId, toggleBenefit, openSource, openingId, error, reset };
}
