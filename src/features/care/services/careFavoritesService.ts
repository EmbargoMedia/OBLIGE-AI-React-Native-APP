import AsyncStorage from '@react-native-async-storage/async-storage';
import { careFavoritesStorageKey, type SavedCarePlace } from '@/features/care/constants/careFavorites';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { curateCarePreview } from '@/features/care/services/careCurationService';

export function resolveSavedCarePlace(record: SavedCarePlace): CarePlace | undefined {
  return curateCarePreview(record.kind, record.countryCode, record.cityCode, 'all', '', '3000').find(place => place.id === record.placeId);
}
export function makeCareFavorite(place: CarePlace): SavedCarePlace {
  const record: SavedCarePlace = { placeId: place.id, kind: place.kind, countryCode: place.countryCode ?? '', cityCode: place.cityCode ?? '', savedAt: new Date().toISOString() };
  if (!resolveSavedCarePlace(record)) throw new Error('저장할 가상 기관을 확인하지 못했습니다.');
  return record;
}
export function validateCareFavorites(value: unknown): SavedCarePlace[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const records: SavedCarePlace[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.placeId !== 'string' || seen.has(item.placeId) || (item.kind !== 'hospital' && item.kind !== 'center') || typeof item.countryCode !== 'string' || typeof item.cityCode !== 'string' || typeof item.savedAt !== 'string' || !Number.isFinite(Date.parse(item.savedAt))) continue;
    const record: SavedCarePlace = { placeId: item.placeId, kind: item.kind, countryCode: item.countryCode, cityCode: item.cityCode, savedAt: item.savedAt };
    if (!resolveSavedCarePlace(record)) continue;
    seen.add(record.placeId);
    records.push(record);
  }
  return records.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
export async function loadCareFavorites(): Promise<SavedCarePlace[]> {
  const raw = await AsyncStorage.getItem(careFavoritesStorageKey);
  if (!raw) return [];
  try { return validateCareFavorites(JSON.parse(raw)); }
  catch { throw new Error('즐겨찾기를 읽지 못했습니다. 다시 불러와 주세요.'); }
}
export async function persistCareFavorites(records: SavedCarePlace[]): Promise<void> {
  // Only fixture identifiers are stored. No photos, GPS coordinates, account or health data.
  await AsyncStorage.setItem(careFavoritesStorageKey, JSON.stringify(validateCareFavorites(records)));
}
export function getCarePlaceDisplayName(place: CarePlace): string {
  const letter = place.id.match(/-([a-e])$/i)?.[1]?.toUpperCase() ?? '';
  return `${place.kind === 'hospital' ? '청력병원' : '청력센터'}${letter ? ` ${letter}` : ''}`;
}
