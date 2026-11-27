import React, { createContext, useCallback, useState, type ReactNode } from 'react';
import { AlertDialog } from '@/shared/ui/AlertDialog';
export interface AlertOptions { title: string; message: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; onConfirm?: () => void; }
interface AlertContextValue { showAlert: (options: AlertOptions) => void; }
export const AlertContext = createContext<AlertContextValue | undefined>(undefined);
export function AlertProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<AlertOptions | null>(null);
  const showAlert = useCallback((next: AlertOptions) => setOptions(next), []);
  const dismiss = useCallback(() => setOptions(null), []);
  const confirm = useCallback(() => { const action = options?.onConfirm; setOptions(null); action?.(); }, [options]);
  return <AlertContext.Provider value={{ showAlert }}>{children}{options ? <AlertDialog {...options} onDismiss={dismiss} onConfirm={confirm} /> : null}</AlertContext.Provider>;
}
