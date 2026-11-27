import * as SecureStore from 'expo-secure-store';
interface Manifest { version: string; count: number; }
let pending: Promise<unknown> = Promise.resolve();
async function readManifest(key: string): Promise<Manifest | null> {
  const stored = await SecureStore.getItemAsync(`${key}.manifest`);
  if (!stored) return null;
  try {
    const manifest = JSON.parse(stored) as Manifest;
    if (!/^[a-zA-Z0-9-]+$/.test(manifest.version) || !Number.isInteger(manifest.count) || manifest.count < 1 || manifest.count > 128) return null;
    return manifest;
  } catch { return null; }
}
async function clearChunks(key: string, manifest: Manifest | null): Promise<void> {
  if (!manifest) return;
  await Promise.all(Array.from({ length: manifest.count }, (_, index) => SecureStore.deleteItemAsync(`${key}.${manifest.version}.${index}`)));
}
function serialize(action: () => Promise<void>): Promise<void> {
  const operation = pending.catch(() => undefined).then(action);
  pending = operation;
  return operation;
}
// Sessions can exceed a single SecureStore entry; each token is stored in encrypted 1800-character chunks.
export const nativeSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    await pending.catch(() => undefined);
    const manifest = await readManifest(key);
    if (!manifest) return null;
    const chunks = await Promise.all(Array.from({ length: manifest.count }, (_, index) => SecureStore.getItemAsync(`${key}.${manifest.version}.${index}`)));
    return chunks.some(chunk => chunk === null) ? null : chunks.join('');
  },
  setItem(key: string, value: string): Promise<void> {
    return serialize(async () => {
      const previous = await readManifest(key);
      const next: Manifest = { version: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`, count: Math.max(1, Math.ceil(value.length / 1800)) };
      if (next.count > 128) throw new Error('로그인 세션 크기가 저장 한도를 초과했습니다.');
      try {
        for (let index = 0; index < next.count; index++) await SecureStore.setItemAsync(`${key}.${next.version}.${index}`, value.slice(index * 1800, (index + 1) * 1800));
        await SecureStore.setItemAsync(`${key}.manifest`, JSON.stringify(next));
      } catch (error) {
        try { await clearChunks(key, next); } catch { /* Preserve the original storage error. */ }
        throw error;
      }
      try { await clearChunks(key, previous); } catch { /* The new session has already been persisted. */ }
    });
  },
  removeItem(key: string): Promise<void> {
    return serialize(async () => {
      const previous = await readManifest(key);
      await SecureStore.deleteItemAsync(`${key}.manifest`);
      await clearChunks(key, previous);
    });
  },
};
