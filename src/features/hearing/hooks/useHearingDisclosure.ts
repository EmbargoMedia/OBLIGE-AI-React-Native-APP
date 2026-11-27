import { useCallback, useState } from 'react';
export function useHearingDisclosure() {
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen(previous => !previous), []);
  return { open, toggle };
}
