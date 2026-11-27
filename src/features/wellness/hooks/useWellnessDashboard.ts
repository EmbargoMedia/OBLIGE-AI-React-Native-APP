import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useDeviceHealth } from '@/features/wellness/hooks/useDeviceHealth';
import { useHappinessScore } from '@/features/wellness/hooks/useHappinessScore';
import { useAlert } from '@/shared/hooks/useAlert';
import { hearingResultRoutes } from '@/features/hearing/constants/hearingTest';
import type { WellnessReportSharePlatform } from '@/features/communication/constants/communication';
import { formatSleep } from '@/features/wellness/services/wellnessService';
import { shareWellnessReport } from '@/features/communication/services/communicationService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useWellnessDashboard() {
  const wellness = useWellness(); const deviceHealth = useDeviceHealth(); const router = useRouter();
  const happiness = useHappinessScore();
  const { showAlert } = useAlert();
  const [reportShareOpen, setReportShareOpen] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const shareLock = useRef(false);
  const hearing = happiness.hearing;
  const openHearing = useCallback(() => {
    if (hearing?.source === 'temporary' && hearing.participant) router.push(hearingResultRoutes[hearing.participant]);
    else router.push('/hearing-history');
  }, [router, hearing]);
  const openCognition = useCallback(() => router.push('/cognition-history'), [router]);
  const startHearing = useCallback(() => router.push('/hearing-test'), [router]);
  const startCognition = useCallback(() => router.push('/cognition-test'), [router]);
  const connectHealth = useCallback(() => { void deviceHealth.connect(); }, [deviceHealth.connect]);
  const refreshHealth = useCallback(() => { void deviceHealth.refresh(); }, [deviceHealth.refresh]);
  const refresh = useCallback(() => { void deviceHealth.refresh(); if (wellness.connected) void wellness.reload(); }, [deviceHealth.refresh, wellness.connected, wellness.reload]);
  const openReportShare = useCallback(() => setReportShareOpen(true), []);
  const closeReportShare = useCallback(() => { if (!shareLock.current) setReportShareOpen(false); }, []);
  const shareReport = useCallback(async (platform: WellnessReportSharePlatform) => {
    if (shareLock.current) return;
    shareLock.current = true;
    setShareBusy(true);
    try {
      const stepGoal = Math.max(100, wellness.preferences.step_goal || 8000);
      const message = await shareWellnessReport(
        {
          happinessScore: happiness.score.value,
          hearingScore: happiness.score.hearing,
          cognitionScore: happiness.score.cognition,
          statusText: happiness.statusText,
          todaySteps: deviceHealth.today?.steps ?? null,
          stepGoal,
          averageSteps: deviceHealth.stats.averageSteps,
          stepDays: deviceHealth.stats.stepDays,
          averageSleepText: formatSleep(deviceHealth.stats.averageSleep),
          sleepDays: deviceHealth.stats.sleepDays,
          generatedDateLabel: new Date().toLocaleDateString('ko-KR'),
        },
        platform,
      );
      setReportShareOpen(false);
      if (message) showAlert({ title: '행복건강 리포트 공유', message });
    } catch (reason) {
      showAlert({ title: '공유를 확인해 주세요', message: getErrorMessage(reason) });
    } finally {
      shareLock.current = false;
      setShareBusy(false);
    }
  }, [wellness.preferences.step_goal, happiness.score, happiness.statusText, deviceHealth.today?.steps, deviceHealth.stats, showAlert]);
  return { wellness, deviceHealth, ...happiness, openHearing, openCognition, startHearing, startCognition, connectHealth, refreshHealth, refresh, reportShareOpen, openReportShare, closeReportShare, shareBusy, shareReport };
}
