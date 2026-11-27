import { useContext } from 'react';
import { ListeningContext } from '@/features/community/contexts/ListeningContext';
export function useListening() { const value = useContext(ListeningContext); if (!value) throw new Error('useListening must be used within ListeningProvider'); return value; }
