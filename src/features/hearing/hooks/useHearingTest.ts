import { useContext } from 'react';
import { HearingTestContext } from '@/features/hearing/contexts/HearingTestContext';
export function useHearingTest() { const value = useContext(HearingTestContext); if (!value) throw new Error('useHearingTest must be used within HearingTestProvider'); return value; }
