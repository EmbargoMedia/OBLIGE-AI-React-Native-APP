import { useCallback, useEffect, useState } from 'react';
export function useHearingShareConsent(visible: boolean) {
  const [accepted, setAccepted] = useState(false);
  useEffect(() => { setAccepted(false); }, [visible]);
  const toggle = useCallback(() => setAccepted(previous => !previous), []);
  return { accepted, toggle };
}
