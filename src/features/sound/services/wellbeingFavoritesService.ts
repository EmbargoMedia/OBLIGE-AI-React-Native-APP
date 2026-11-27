import AsyncStorage from '@react-native-async-storage/async-storage';
import { wellbeingCollections, type WellbeingCollectionId } from '@/supabase/functions/_shared/wellbeingCatalog';

const storageKey = 'oblige.wellbeing.favoriteCollections.v1';
export function validateWellbeingFavorites(value: unknown): WellbeingCollectionId[] {
  if (!Array.isArray(value)) return [];
  const allowed = new Set<string>(wellbeingCollections.map(item => item.id));
  return [...new Set(value.filter((id): id is WellbeingCollectionId => typeof id === 'string' && allowed.has(id)))];
}
export async function loadWellbeingFavorites(): Promise<WellbeingCollectionId[]> {
  const stored = await AsyncStorage.getItem(storageKey);
  if (!stored) return [];
  try { return validateWellbeingFavorites(JSON.parse(stored)); }
  catch { throw new Error('저장된 즐겨찾기를 읽지 못했습니다. 다시 불러와 주세요.'); }
}
export async function saveWellbeingFavorites(ids: WellbeingCollectionId[]): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(validateWellbeingFavorites(ids)));
}
