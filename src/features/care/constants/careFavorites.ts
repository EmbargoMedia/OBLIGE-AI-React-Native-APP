export const careFavoritesStorageKey = 'oblige.care-favorites.v1';
export interface SavedCarePlace {
  placeId: string;
  kind: 'hospital' | 'center';
  countryCode: string;
  cityCode: string;
  savedAt: string;
}
