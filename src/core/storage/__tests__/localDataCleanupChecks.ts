import { isLocalDataClearing, registerLocalDataDrain, withLocalDataCleanup } from '@/core/storage/localDataLifecycleService';
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Explicitly callable async coordination checks. These do not erase actual data.
export async function runLocalDataCleanupChecks(): Promise<boolean> {
  check(!isLocalDataClearing(), 'Cleanup should initially be idle.');
  let finishWrite: () => void = () => undefined;
  let writeFinished = false;
  const pendingWrite = new Promise<void>(resolve => { finishWrite = () => { writeFinished = true; resolve(); }; });
  const unregister = registerLocalDataDrain(() => pendingWrite);
  let cleanupRan = false;
  try {
    const job = withLocalDataCleanup(async () => {
      check(writeFinished, 'Deletion must wait for pending record writes to finish.');
      check(isLocalDataClearing(), 'New writes remain blocked during record deletion.');
      cleanupRan = true; return 'cleaned';
    });
    check(isLocalDataClearing(), 'Cleanup state must change before awaiting old writes.');
    check(!cleanupRan, 'Pending writes must not recreate records after deletion.');
    finishWrite();
    check(await job === 'cleaned', 'The cleanup result should be preserved.');
    check(cleanupRan && !isLocalDataClearing(), 'Successful cleanup releases the write gate.');
  } finally { finishWrite(); unregister(); }
  let failed = false;
  try { await withLocalDataCleanup(async () => { throw new Error('simulated cleanup failure'); }); }
  catch { failed = true; }
  check(failed && !isLocalDataClearing(), 'Failure must release the write gate for a visible retry.');
  return true;
}
