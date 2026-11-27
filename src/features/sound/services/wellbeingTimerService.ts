// Selected volume is never changed by the fade. Gain follows active timer time,
// so pausing freezes it and changing/removing the timer restores the base volume.
export const wellbeingFadeDurationMs = 10000;
export function getWellbeingEffectiveVolume(volume: number, remainingMs: number | null): number {
  const base = Math.max(0, Math.min(0.5, Number.isFinite(volume) ? volume : 0.35));
  const gain = remainingMs === null ? 1 : Math.max(0, Math.min(1, remainingMs / wellbeingFadeDurationMs));
  return base * gain;
}
