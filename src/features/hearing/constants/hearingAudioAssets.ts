export type HearingAssetModule = number | string | { uri: string; width: number; height: number };

// Bundled pure-tone WAV files under assets/audio only (5000 Hz uses synthesized fallback).
export const hearingToneAssets: Readonly<Record<string, HearingAssetModule>> = {
  '500-40': require('@/assets/audio/audiocheck.net_puretone_500_40.wav'),
  '500-50': require('@/assets/audio/audiocheck.net_puretone_500_50.wav'),
  '500-60': require('@/assets/audio/audiocheck.net_puretone_500_60.wav'),
  '500-70': require('@/assets/audio/audiocheck.net_puretone_500_70.wav'),
  '1000-40': require('@/assets/audio/audiocheck.net_puretone_1000_40.wav'),
  '1000-50': require('@/assets/audio/audiocheck.net_puretone_1000_50.wav'),
  '1000-60': require('@/assets/audio/audiocheck.net_puretone_1000_60.wav'),
  '1000-70': require('@/assets/audio/audiocheck.net_puretone_1000_70.wav'),
  '2000-40': require('@/assets/audio/audiocheck.net_puretone_2000_40.wav'),
  '2000-50': require('@/assets/audio/audiocheck.net_puretone_2000_50.wav'),
  '2000-60': require('@/assets/audio/audiocheck.net_puretone_2000_60.wav'),
  '2000-70': require('@/assets/audio/audiocheck.net_puretone_2000_70.wav'),
  '3000-40': require('@/assets/audio/hearing_test_3000Hz_40dB.wav'),
  '3000-50': require('@/assets/audio/hearing_test_3000Hz_50dB.wav'),
  '3000-60': require('@/assets/audio/hearing_test_3000Hz_60dB.wav'),
  '3000-70': require('@/assets/audio/hearing_test_3000Hz_70dB.wav'),
  '4000-40': require('@/assets/audio/audiocheck.net_puretone_4000_40.wav'),
  '4000-50': require('@/assets/audio/audiocheck.net_puretone_4000_50.wav'),
  '4000-60': require('@/assets/audio/audiocheck.net_puretone_4000_60.wav'),
  '4000-70': require('@/assets/audio/audiocheck.net_puretone_4000_70.wav'),
  '8000-40': require('@/assets/audio/audiocheck.net_puretone_8000_40.wav'),
  '8000-50': require('@/assets/audio/audiocheck.net_puretone_8000_50.wav'),
  '8000-60': require('@/assets/audio/audiocheck.net_puretone_8000_60.wav'),
  '8000-70': require('@/assets/audio/audiocheck.net_puretone_8000_70.wav'),
};

export function getHearingToneAsset(frequency: number, level: number): HearingAssetModule | null {
  return hearingToneAssets[`${frequency}-${level}`] ?? null;
}
