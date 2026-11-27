import { Platform } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';

// Serialize rotation and restoration so closing during a rotation cannot leave the app locked.
export function createChatOrientationSession() {
  const initial = Platform.OS === 'web' ? null : ScreenOrientation.getOrientationLockAsync().catch(() => ScreenOrientation.OrientationLock.DEFAULT);
  let operation: Promise<unknown> = Promise.resolve();
  let closed = false;
  return {
    rotate: async () => {
      if (!initial || closed) return;
      operation = operation.catch(() => undefined).then(async () => {
        if (closed) return;
        await initial;
        const current = await ScreenOrientation.getOrientationAsync();
        const landscape = current === ScreenOrientation.Orientation.LANDSCAPE_LEFT || current === ScreenOrientation.Orientation.LANDSCAPE_RIGHT;
        await ScreenOrientation.lockAsync(landscape ? ScreenOrientation.OrientationLock.PORTRAIT_UP : ScreenOrientation.OrientationLock.LANDSCAPE);
      });
      await operation;
    },
    restore: () => {
      closed = true;
      if (initial) operation = operation.catch(() => undefined).then(async () => { await ScreenOrientation.lockAsync(await initial); }).catch(() => undefined);
    },
  };
}
