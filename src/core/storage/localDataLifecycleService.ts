// Coordinate device-record cleanup with pending hook writes, without importing React.
const drains = new Set<() => Promise<void>>();
let clearing = false;
export function isLocalDataClearing(): boolean { return clearing; }
export function registerLocalDataDrain(drain: () => Promise<void>): () => void { drains.add(drain); return () => { drains.delete(drain); }; }
export async function waitForLocalDataIdle(isBusy: () => boolean): Promise<void> {
  const deadline = Date.now() + 30000;
  while (isBusy()) { if (Date.now() > deadline) throw new Error('기기 내 저장 작업이 끝나지 않았습니다. 정리를 다시 시도해 주세요.'); await new Promise<void>(resolve => setTimeout(resolve, 50)); }
}
export async function withLocalDataCleanup<T>(operation: () => Promise<T>): Promise<T> {
  if (clearing) throw new Error('기기 기록을 정리하는 중입니다.');
  clearing = true;
  try { await Promise.all(Array.from(drains, drain => drain())); return await operation(); }
  finally { clearing = false; }
}
