import React, { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { getCommunityCatalogs, type CommunityCountry, type CommunityLanguage } from '@/features/community/services/listeningCommunityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
interface ListeningValue { countries: CommunityCountry[]; languages: CommunityLanguage[]; country: string; setCountry: (value: string) => void; language: string; setLanguage: (value: string) => void; loading: boolean; error: string; retry: () => void; }
export const ListeningContext = createContext<ListeningValue | undefined>(undefined);
export function ListeningProvider({ children }: { children: ReactNode }) {
  const [countries, setCountries] = useState<CommunityCountry[]>([]);
  const [languages, setLanguages] = useState<CommunityLanguage[]>([]);
  const [country, setCountry] = useState('all');
  const [language, setLanguage] = useState('original');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    let active = true; setLoading(true);
    void getCommunityCatalogs().then(data => { if (active) { setCountries(data.countries); setLanguages(data.languages); setError(''); } }).catch(reason => { if (active) setError(getErrorMessage(reason)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);
  return <ListeningContext.Provider value={{ countries, languages, country, setCountry, language, setLanguage, loading, error, retry }}>{children}</ListeningContext.Provider>;
}
