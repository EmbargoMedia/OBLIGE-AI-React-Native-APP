import { useCallback, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';
import { careFocusOptions, type CareFocus, type CarePlace } from '@/features/care/constants/careLounge';
import { careCountryOptions } from '@/features/care/constants/careGeography';
import { careRadiusOptions, type CareRadius } from '@/features/care/constants/careCuration';
import { findCareCountry, getCareCityOptions, isCareCityInCountry } from '@/features/care/services/careHospitalDirectoryService';
import { curateCarePreview, isCareRadius } from '@/features/care/services/careCurationService';

export function useCareDirectory(kind: CarePlace['kind']) {
  const [country, setCountry] = useState('KR');
  const [city, setCity] = useState('KR-seoul');
  const [focus, setFocus] = useState<CareFocus>('all');
  const [radius, setRadius] = useState<CareRadius>('1000');
  const [query, setQuery] = useState(''); const [searchedQuery, setSearchedQuery] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selectedPlace, setSelectedPlace] = useState<CarePlace | null>(null);
  const [locationNotice, setLocationNotice] = useState('');
  const cityOptions = useMemo(() => getCareCityOptions(country).filter(item => item.value !== 'all'), [country]);
  const countryLabel = findCareCountry(country)?.label ?? '나라 선택';
  const cityLabel = cityOptions.find(item => item.value === city)?.label ?? '도시 선택';
  const regionLabel = `${countryLabel} · ${cityLabel}`;
  const radiusLabel = careRadiusOptions.find(item => item.value === radius)?.label ?? '1km';
  const focusLabel = careFocusOptions.find(item => item.value === focus)?.label ?? '전체';
  const places = useMemo(() => curateCarePreview(kind, country, city, focus, searchedQuery, radius), [kind, country, city, focus, searchedQuery, radius]);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  const clearSelection = useCallback(() => { setQuery(''); setSearchedQuery(''); setLocationNotice(''); closePlace(); }, [closePlace]);
  const changeCountry = useCallback((value: string) => {
    const next = findCareCountry(value);
    if (!next?.cities.length) return;
    Keyboard.dismiss(); setCountry(value); setCity(next.cities[0].value); clearSelection();
  }, [clearSelection]);
  const changeCity = useCallback((value: string) => {
    if (value === 'all' || !isCareCityInCountry(country, value)) return;
    Keyboard.dismiss(); setCity(value); clearSelection();
  }, [country, clearSelection]);
  const changeRadius = useCallback((value: CareRadius) => {
    if (!isCareRadius(value)) return;
    Keyboard.dismiss(); setRadius(value); closePlace();
  }, [closePlace]);
  const changeFocus = useCallback((value: CareFocus) => { setFocus(value); closePlace(); }, [closePlace]);
  const search = useCallback(() => { Keyboard.dismiss(); setSearchedQuery(query.trim()); closePlace(); }, [query, closePlace]);
  const changeQuery = useCallback((value: string) => { setQuery(value); if (!value.trim()) setSearchedQuery(''); }, []);
  const selectPlace = useCallback((place: CarePlace) => { Keyboard.dismiss(); setSelectedPlace(place); }, []);
  const requestLocationPreview = useCallback(() => { Keyboard.dismiss(); setLocationNotice(`${cityLabel}의 가상 기준점을 사용합니다. 실제 현재 위치를 요청하거나 수집하지 않습니다.`); }, [cityLabel]);
  const reset = useCallback(() => { Keyboard.dismiss(); setCountry('KR'); setCity('KR-seoul'); setFocus('all'); setRadius('1000'); setView('list'); clearSelection(); }, [clearSelection]);
  return { country, countryLabel, countryOptions: careCountryOptions, changeCountry, city, cityOptions, changeCity, regionLabel, cityLabel, focus, focusLabel, setFocus: changeFocus, query, changeQuery, searchedQuery, search, view, setView, places, radius, radiusLabel, radiusOptions: careRadiusOptions, changeRadius, locationNotice, requestLocationPreview, selectedPlace, selectPlace, closePlace, reset };
}
