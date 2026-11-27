import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  MapPin,
  Navigation,
  Calendar,
  Star,
  ArrowRight,
  ArrowLeft,
  Clock,
  Building2,
  X,
  Search,
  AlertTriangle,
  RefreshCw,
  Maximize2,
  Minimize2,
  Plus,
  Minus,
  LocateFixed,
  Layers,
  Phone,
  Globe,
  ExternalLink,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { CareClinic, Language } from '../types';
import { getT, tr } from '../utils/localize';
import { createParticipantReferral } from '../lib/supabase';
import {
  GlobalCoordinates,
  GoogleCircleInstance,
  GoogleMapInstance,
  GoogleMapsNamespace,
  GoogleOverlayViewInstance,
  GooglePolylineInstance,
  RouteDistanceMetric,
  GOOGLE_MAP_DARK_STYLES,
  GOOGLE_MAP_LIGHT_STYLES,
  computeExactDistanceKm,
  computeLiveDrivingRoute,
  computeLiveRouteDistances,
  createHtmlMapPin,
  discoverGlobalHearingClinics,
  enrichClinicPlaceDetails,
  escapeHtml,
  formatDistanceLabel,
  geocodeGlobalQuery,
  getGoogleMapsApiKey,
  getTimezoneFallbackLocation,
  isWithinSouthKorea,
  loadGoogleMapsSdk,
  resolveGlobalUserLocation,
  reverseGeocodeLabel,
} from '../lib/googleMaps';
import {
  needsTranslation,
  translateAddress,
  translateBatch,
  translateClinicName,
  translateText,
} from '../lib/autoTranslate';

async function localizeClinicList(list: CareClinic[], lang: Language): Promise<CareClinic[]> {
  if (list.length === 0 || lang === 'en') return list;

  return Promise.all(
    list.map(async (c) => {
      const [name, address, doctorInfo, openingHours, tags] = await Promise.all([
        translateClinicName(c.name, lang),
        translateAddress(c.address, lang),
        c.doctorInfo && needsTranslation(c.doctorInfo, lang)
          ? translateText(c.doctorInfo, lang)
          : Promise.resolve(c.doctorInfo),
        c.openingHours && needsTranslation(c.openingHours, lang)
          ? translateText(c.openingHours, lang)
          : Promise.resolve(c.openingHours),
        translateBatch(c.tags, lang),
      ]);

      return {
        ...c,
        name,
        address,
        doctorInfo,
        openingHours,
        tags,
      };
    })
  );
}

// Ephemeral in-memory session cache (no persistent localStorage caching of Place data per GMP ToS)
const SESSION_CLINIC_CACHE = new Map<
  string,
  { ts: number; clinics: CareClinic[]; provider: 'google' | 'fallback' }
>();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes in-memory
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RADIUS_OPTIONS = [
  { valueKm: 0.1, label: '100 m' },
  { valueKm: 0.5, label: '500 m' },
  { valueKm: 1, label: '1 km' },
  { valueKm: 2, label: '2 km' },
  { valueKm: 3, label: '3 km' },
  { valueKm: 5, label: '5 km' },
  { valueKm: 10, label: '10 km' },
] as const;

const formatRadiusLabel = (km: number): string =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km} km`;

interface Step6Props {
  language: Language;
  participantId?: string;
  onNext: () => void;
  onPrev: () => void;
}

const CATEGORY_THEMES: Record<
  string,
  {
    color: string;
    border: string;
    badgeBg: string;
    badgeText: string;
    pinBg: string;
    pinBorder: string;
  }
> = {
  '이비인후과': {
    color: '#2563eb',
    border: '#1d4ed8',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700 border-blue-200',
    pinBg: '#2563eb',
    pinBorder: '#60a5fa',
  },
  '청각연구소': {
    color: '#7c3aed',
    border: '#6d28d9',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700 border-purple-200',
    pinBg: '#7c3aed',
    pinBorder: '#c084fc',
  },
  '보청기센터': {
    color: '#059669',
    border: '#047857',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700 border-emerald-200',
    pinBg: '#059669',
    pinBorder: '#34d399',
  },
  '청각재활': {
    color: '#d97706',
    border: '#b45309',
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700 border-amber-200',
    pinBg: '#d97706',
    pinBorder: '#fbbf24',
  },
  '이명/상담': {
    color: '#e11d48',
    border: '#be123c',
    badgeBg: 'bg-rose-50',
    badgeText: 'text-rose-700 border-rose-200',
    pinBg: '#e11d48',
    pinBorder: '#fb7185',
  },
};

const getCategoryTheme = (cat: string) =>
  CATEGORY_THEMES[cat] || {
    color: '#6366f1',
    border: '#4f46e5',
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700 border-indigo-200',
    pinBg: '#4f46e5',
    pinBorder: '#818cf8',
  };

export const Step6CareInstitutions: React.FC<Step6Props> = ({
  language,
  participantId,
  onNext,
  onPrev,
}) => {
  const isKo = language === 'ko';
  const t = getT(language);
  const trText = (en: string, ko: string) => (isKo ? ko : tr(en, language));

  // Filter, Sort & Radius state
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [selectedClinic, setSelectedClinic] = useState<CareClinic | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'reviews'>('distance');
  const [radiusKm, setRadiusKm] = useState<number>(5);

  // Fullscreen & Theme state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapTheme, setMapTheme] = useState<'voyager' | 'dark'>('voyager');

  // Auto-scroll request state when clicking a place on the map
  const [scrollRequest, setScrollRequest] = useState<{ clinicId: string; nonce: number } | null>(
    null
  );

  // Environment-only Google Maps SDK state (no frontend API key input)
  const apiKey = getGoogleMapsApiKey();
  const [sdkStatus, setSdkStatus] = useState<'unconfigured' | 'loading' | 'ready' | 'error'>(() =>
    apiKey ? 'loading' : 'unconfigured'
  );
  const googleMapsRef = useRef<GoogleMapsNamespace | null>(null);

  // Instant initial location from timezone/locale so UI is never blank or '...'
  const initialFallback = useMemo(() => getTimezoneFallbackLocation(language), [language]);

  // 1) User's REAL LIVE LOCATION (never overwritten by searching another city/area!)
  const [liveUserCoords, setLiveUserCoords] = useState<GlobalCoordinates | null>(() => ({
    lat: initialFallback.lat,
    lng: initialFallback.lng,
  }));
  const [liveLocationSource, setLiveLocationSource] = useState<'gps' | 'ip' | 'timezone' | null>('timezone');
  const [liveLocationLabel, setLiveLocationLabel] = useState<string>(() => initialFallback.label || '');
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [liveAccuracyMeters, setLiveAccuracyMeters] = useState<number | null>(null);

  // 2) Active Search Area Center (defaults to liveUserCoords; moves when searching a city/address or panning)
  const [searchCenterCoords, setSearchCenterCoords] = useState<GlobalCoordinates | null>(() => ({
    lat: initialFallback.lat,
    lng: initialFallback.lng,
  }));
  const [locationMode, setLocationMode] = useState<'live' | 'search'>('live');
  const [searchLocationLabel, setSearchLocationLabel] = useState<string>(() => initialFallback.label || '');
  const [globalLocationInput, setGlobalLocationInput] = useState<string>('');
  const [searchingLocation, setSearchingLocation] = useState<boolean>(false);

  const liveUserCoordsRef = useRef<GlobalCoordinates | null>(null);
  liveUserCoordsRef.current = liveUserCoords;
  const liveLocationSourceRef = useRef<'gps' | 'ip' | 'timezone' | null>(null);
  liveLocationSourceRef.current = liveLocationSource;
  const locationModeRef = useRef<'live' | 'search'>('live');
  locationModeRef.current = locationMode;

  // Map pan / "Search this area" state
  const [pannedCenter, setPannedCenter] = useState<GlobalCoordinates | null>(null);

  // Clinics, Route Distance Matrix & Provider state
  const [clinics, setClinics] = useState<CareClinic[]>([]);
  const rawClinicsRef = useRef<CareClinic[]>([]);
  const activeLanguageRef = useRef<Language>(language);
  activeLanguageRef.current = language;
  const [routeMetricsByKey, setRouteMetricsByKey] = useState<Record<string, RouteDistanceMetric>>(
    {}
  );
  const requestedRouteKeysRef = useRef<Set<string>>(new Set());
  const [dataProvider, setDataProvider] = useState<'google' | 'fallback'>('google');
  const [loading, setLoading] = useState(true);

  // Modals & Route preview state
  const [referralMessage, setReferralMessage] = useState<string | null>(null);
  const [referralSaving, setReferralSaving] = useState(false);
  const [directionsClinic, setDirectionsClinic] = useState<CareClinic | null>(null);
  const [routeSummary, setRouteSummary] = useState<{ distance: string; duration: string } | null>(
    null
  );

  // Google Map DOM & Instance Refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const fullscreenMapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<GoogleMapInstance | null>(null);
  const overlaysRef = useRef<GoogleOverlayViewInstance[]>([]);
  const radiusCircleRef = useRef<GoogleCircleInstance | null>(null);
  const routePolylinesRef = useRef<GooglePolylineInstance[]>([]);
  const fittedBoundsKeyRef = useRef<string>('');

  // Recommendation List Scroll Refs (Inline & Fullscreen)
  const inlineListRef = useRef<HTMLDivElement | null>(null);
  const fullscreenListRef = useRef<HTMLDivElement | null>(null);
  const inlineCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const fullscreenCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Modal scroll anchor refs (ensures modals stay centered even inside iframes)
  const directionsModalRef = useRef<HTMLDivElement | null>(null);
  const referralModalRef = useRef<HTMLDivElement | null>(null);

  const categories = ['전체', '이비인후과', '보청기센터', '청각연구소', '청각재활', '이명/상담'];

  const clinicName = useCallback(
    (clinic: CareClinic) => clinic.name,
    []
  );
  const clinicCategory = useCallback(
    (category: string) =>
      (t.clinics.categories as Record<string, string>)[category] ?? category,
    [t.clinics.categories]
  );
  const clinicDoctor = useCallback(
    (doctorInfo: string) => doctorInfo,
    []
  );
  const clinicHours = useCallback(
    (openingHours: string) => openingHours,
    []
  );
  const clinicTag = useCallback(
    (tag: string) => tag,
    []
  );

  // Escape key closes fullscreen map + lock body scroll while maximized
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // Listen for runtime Google Maps auth failures
  useEffect(() => {
    const onAuthFailure = () => {
      googleMapsRef.current = null;
      setSdkStatus('error');
    };
    window.addEventListener('oblige-gmaps-auth-failure', onAuthFailure);
    return () => window.removeEventListener('oblige-gmaps-auth-failure', onAuthFailure);
  }, []);

  // Load Google Maps JavaScript SDK from env key
  useEffect(() => {
    if (!apiKey) {
      googleMapsRef.current = null;
      setSdkStatus('unconfigured');
      return;
    }

    let cancelled = false;
    setSdkStatus('loading');

    loadGoogleMapsSdk(apiKey, language)
      .then((maps) => {
        if (cancelled) return;
        googleMapsRef.current = maps;
        setSdkStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        googleMapsRef.current = null;
        setSdkStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  // Purge any legacy persistent clinic cache from localStorage once on mount
  useEffect(() => {
    try {
      localStorage.removeItem('ch_gmaps_clinics_v3');
    } catch {
      // ignore storage access issues
    }
  }, []);

  // Resolve user's REAL live global coordinates on mount + keep updated via watchPosition
  useEffect(() => {
    let active = true;
    resolveGlobalUserLocation(language).then((resolved) => {
      if (!active) return;
      const resolvedSource: 'gps' | 'ip' | 'timezone' =
        resolved.source === 'gps' ? 'gps' : resolved.source === 'ip' ? 'ip' : 'timezone';
      const coords = { lat: resolved.lat, lng: resolved.lng };

      // Do not downgrade an already locked GPS fix with an IP/timezone fallback
      if (liveLocationSourceRef.current === 'gps' && resolvedSource !== 'gps') {
        return;
      }

      setLiveUserCoords(coords);
      setLiveLocationSource(resolvedSource);
      setLiveAccuracyMeters(resolved.accuracyMeters ?? null);
      if (resolved.label) {
        setLiveLocationLabel(resolved.label);
      }
      setGpsError(resolved.errorMessage ?? null);

      if (locationModeRef.current === 'live') {
        setSearchCenterCoords(coords);
        if (resolved.label) {
          setSearchLocationLabel(resolved.label);
        }
      }
    });

    let watchId: number | null = null;
    let consecutiveWatchErrors = 0;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        watchId = navigator.geolocation.watchPosition(
          (pos) => {
            if (!active) return;
            const nextCoords = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            };
            const prevLive = liveUserCoordsRef.current;
            const wasGps = liveLocationSourceRef.current === 'gps';
            const movedKm = prevLive
              ? computeExactDistanceKm(
                  prevLive.lat,
                  prevLive.lng,
                  nextCoords.lat,
                  nextCoords.lng
                )
              : Infinity;

            consecutiveWatchErrors = 0;
            if (!prevLive || !wasGps || movedKm >= 0.02) {
              setLiveUserCoords(nextCoords);
              setLiveLocationSource('gps');
              setLiveAccuracyMeters(pos.coords.accuracy);
              setGpsError(null);

              if (locationModeRef.current === 'live' && (!prevLive || !wasGps || movedKm >= 0.05)) {
                setSearchCenterCoords(nextCoords);
              }
            }
          },
          (err) => {
            // kCLErrorLocationUnknown (POSITION_UNAVAILABLE) is often transient on macOS, so keep
            // watching to upgrade to a precise fix once CoreLocation gets one. Stop on permission
            // denial, or after repeated failures to avoid flooding the console.
            consecutiveWatchErrors += 1;
            const shouldStop = err.code === 1 || consecutiveWatchErrors >= 5;
            if (shouldStop && watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
              try {
                navigator.geolocation.clearWatch(watchId);
              } catch {
                // ignore
              }
              watchId = null;
            }
          },
          {
            enableHighAccuracy: false,
            maximumAge: 300000,
            timeout: 20000,
          }
        );
      } catch {
        // ignore watchPosition initialization issues
      }
    }

    return () => {
      active = false;
      if (watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [language]);

  // Reverse geocode human-readable label for user's LIVE location
  useEffect(() => {
    if (!liveUserCoords) return;
    let active = true;
    const maps = sdkStatus === 'ready' ? googleMapsRef.current : null;
    reverseGeocodeLabel(liveUserCoords.lat, liveUserCoords.lng, language, maps).then((label) => {
      if (!active || !label) return;
      setLiveLocationLabel(label);
      if (locationModeRef.current === 'live') {
        setSearchLocationLabel(label);
      }
    });
    return () => {
      active = false;
    };
  }, [liveUserCoords, language, sdkStatus]);

  // Reverse geocode human-readable label for active SEARCH area when panning/searching
  useEffect(() => {
    if (!searchCenterCoords || locationMode !== 'search') return;
    let active = true;
    const maps = sdkStatus === 'ready' ? googleMapsRef.current : null;
    reverseGeocodeLabel(searchCenterCoords.lat, searchCenterCoords.lng, language, maps).then(
      (label) => {
        if (!active || !label) return;
        setSearchLocationLabel((prev) => prev || label);
      }
    );
    return () => {
      active = false;
    };
  }, [searchCenterCoords, locationMode, language, sdkStatus]);

  // Smoothly scroll the active recommendation panel to the exact selected clinic card
  const scrollRecommendationPanelToClinic = useCallback(
    (clinicId: string, fullscreenMode: boolean) => {
      const container = fullscreenMode ? fullscreenListRef.current : inlineListRef.current;
      const cardMap = fullscreenMode ? fullscreenCardRefs.current : inlineCardRefs.current;
      const cardEl = cardMap[clinicId];
      if (!container || !cardEl) return;

      const targetScrollTop =
        cardEl.offsetTop - Math.max(12, (container.clientHeight - cardEl.offsetHeight) / 2);

      container.scrollTo({
        top: Math.max(0, targetScrollTop),
        behavior: 'smooth',
      });
    },
    []
  );

  // Execute smooth auto-scroll whenever a place is clicked on the map (or when toggling fullscreen with a selected clinic)
  useEffect(() => {
    if (!scrollRequest) return;
    const rafId = requestAnimationFrame(() => {
      scrollRecommendationPanelToClinic(scrollRequest.clinicId, isFullscreen);
    });
    return () => cancelAnimationFrame(rafId);
  }, [scrollRequest, isFullscreen, scrollRecommendationPanelToClinic]);

  // Also ensure selected card stays scrolled into view when switching between inline and fullscreen
  useEffect(() => {
    if (!selectedClinic) return;
    const timer = setTimeout(() => {
      scrollRecommendationPanelToClinic(selectedClinic.id, isFullscreen);
    }, 120);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen]);

  // Fetch clinics within `radius` around `(searchLat, searchLng)` while measuring distances from `liveUserCoords`
  const loadClinicsForLocation = useCallback(
    async (searchLat: number, searchLng: number, radius: number, forceRefresh = false) => {
      if (apiKey && sdkStatus === 'loading') {
        return;
      }

      const maps = sdkStatus === 'ready' ? googleMapsRef.current : null;
      const expectedProvider = maps ? 'google' : 'fallback';
      const cacheFingerprint = `${searchLat.toFixed(4)}:${searchLng.toFixed(4)}:${radius}:${expectedProvider}`;

      if (!forceRefresh) {
        const cached = SESSION_CLINIC_CACHE.get(cacheFingerprint);
        if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
          rawClinicsRef.current = cached.clinics;
          const localized = await localizeClinicList(cached.clinics, activeLanguageRef.current);
          setClinics(localized);
          setDataProvider(cached.provider);
          setSelectedClinic((prev) => {
            if (prev && localized.some((c) => c.id === prev.id)) return prev;
            return localized[0] ?? null;
          });
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      setPannedCenter(null);

      try {
        const liveOrigin = liveUserCoordsRef.current ?? { lat: searchLat, lng: searchLng };
        const currentLang = activeLanguageRef.current;

        const globalResult = await discoverGlobalHearingClinics({
          lat: searchLat,
          lng: searchLng,
          radiusKm: radius,
          language: currentLang,
          maps,
          userLocation: liveOrigin,
        });

        // Deduplicate Google Places results by placeId or normalized name
        const deduped: CareClinic[] = [];
        for (const candidate of globalResult.clinics) {
          if (
            computeExactDistanceKm(searchLat, searchLng, candidate.lat, candidate.lng) > radius
          ) {
            continue;
          }
          const isDuplicate = deduped.some(
            (existing) =>
              (candidate.placeId && existing.placeId === candidate.placeId) ||
              (existing.name.toLowerCase().trim() === candidate.name.toLowerCase().trim() &&
                computeExactDistanceKm(existing.lat, existing.lng, candidate.lat, candidate.lng) <
                  0.15)
          );
          if (!isDuplicate) {
            deduped.push({
              ...candidate,
              distanceKm: computeExactDistanceKm(
                liveOrigin.lat,
                liveOrigin.lng,
                candidate.lat,
                candidate.lng
              ),
            });
          }
        }

        deduped.sort((a, b) => a.distanceKm - b.distanceKm);
        rawClinicsRef.current = deduped;
        const localizedClinics = await localizeClinicList(deduped, currentLang);

        setClinics(localizedClinics);
        setDataProvider('google');
        setSelectedClinic((prev) => {
          if (prev) {
            const matched = localizedClinics.find((c) => c.id === prev.id);
            if (matched) return matched;
          }
          return localizedClinics[0] ?? null;
        });

        SESSION_CLINIC_CACHE.set(cacheFingerprint, {
          ts: Date.now(),
          clinics: deduped,
          provider: 'google',
        });
      } catch (err) {
        console.warn('[Step6] Global clinic discovery error:', err);
        setClinics([]);
        setSelectedClinic(null);
      } finally {
        setLoading(false);
      }
    },
    [apiKey, sdkStatus]
  );

  // Dedicated effect: When language changes, preserve existing recommendations!
  // Do NOT reload recs, do NOT wipe the list, do NOT call Google Places API again.
  // Simply localize the existing clinic cards in-place.
  const prevLanguageRef = useRef<Language>(language);
  useEffect(() => {
    activeLanguageRef.current = language;
    if (prevLanguageRef.current === language) return;
    prevLanguageRef.current = language;

    if (rawClinicsRef.current.length > 0) {
      void localizeClinicList(rawClinicsRef.current, language).then((localized) => {
        if (activeLanguageRef.current === language) {
          setClinics(localized);
          setSelectedClinic((prev) => {
            if (!prev) return null;
            return localized.find((c) => c.id === prev.id) ?? prev;
          });
        }
      });
    }

    if (liveUserCoords) {
      reverseGeocodeLabel(liveUserCoords.lat, liveUserCoords.lng, language, googleMapsRef.current).then(
        (lbl) => {
          if (!lbl) return;
          setLiveLocationLabel(lbl);
          if (locationModeRef.current === 'live') {
            setSearchLocationLabel(lbl);
          }
        }
      );
    }
    if (searchCenterCoords && locationModeRef.current === 'search') {
      reverseGeocodeLabel(searchCenterCoords.lat, searchCenterCoords.lng, language, googleMapsRef.current).then(
        (lbl) => {
          if (lbl) setSearchLocationLabel(lbl);
        }
      );
    }
  }, [language]);

  // Trigger clinic discovery whenever search center, radius, or SDK readiness updates
  useEffect(() => {
    if (!searchCenterCoords) return;
    if (apiKey && sdkStatus === 'loading') return;
    void loadClinicsForLocation(searchCenterCoords.lat, searchCenterCoords.lng, radiusKm);
  }, [searchCenterCoords, radiusKm, apiKey, sdkStatus, loadClinicsForLocation]);

  // Exact live-location origin used to measure distance to every clinic result
  const distanceOrigin = liveUserCoords ?? searchCenterCoords;
  const distanceOriginKey = distanceOrigin
    ? `${distanceOrigin.lat.toFixed(4)},${distanceOrigin.lng.toFixed(4)}`
    : '';

  // Upgrade nearby/regional clinics with exact Google Routes driving distances from liveUserCoords
  useEffect(() => {
    const maps = sdkStatus === 'ready' ? googleMapsRef.current : null;
    if (!maps || !distanceOrigin || !distanceOriginKey || clinics.length === 0) return;

    const pending = clinics.filter(
      (c) => !requestedRouteKeysRef.current.has(`${distanceOriginKey}->${c.id}`)
    );
    if (pending.length === 0) return;

    pending.forEach((c) => {
      requestedRouteKeysRef.current.add(`${distanceOriginKey}->${c.id}`);
    });

    let cancelled = false;
    computeLiveRouteDistances({
      maps,
      liveOrigin: distanceOrigin,
      clinics: pending,
      language,
    }).then((matrixMap) => {
      if (cancelled || Object.keys(matrixMap).length === 0) return;
      setRouteMetricsByKey((prev) => {
        const next = { ...prev };
        for (const [clinicId, metric] of Object.entries(matrixMap)) {
          next[`${distanceOriginKey}->${clinicId}`] = metric;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [sdkStatus, distanceOrigin, distanceOriginKey, clinics, language]);

  // Reactively compute exact distance from user's LIVE location for every single clinic result
  const clinicsWithLiveDistance = useMemo(() => {
    if (!distanceOrigin) return clinics;
    return clinics.map((c) => {
      const routeMetric = distanceOriginKey
        ? routeMetricsByKey[`${distanceOriginKey}->${c.id}`]
        : undefined;
      const exactGeodesicKm = computeExactDistanceKm(
        distanceOrigin.lat,
        distanceOrigin.lng,
        c.lat,
        c.lng
      );
      return {
        ...c,
        distanceKm: routeMetric ? routeMetric.distanceKm : exactGeodesicKm,
      };
    });
  }, [clinics, distanceOrigin, distanceOriginKey, routeMetricsByKey]);

  const clinicsRef = useRef<CareClinic[]>([]);
  clinicsRef.current = clinicsWithLiveDistance;

  const activeSelectedClinic = useMemo(
    () =>
      selectedClinic
        ? clinicsWithLiveDistance.find((c) => c.id === selectedClinic.id) ?? selectedClinic
        : null,
    [selectedClinic, clinicsWithLiveDistance]
  );

  const activeDirectionsClinic = useMemo(
    () =>
      directionsClinic
        ? clinicsWithLiveDistance.find((c) => c.id === directionsClinic.id) ?? directionsClinic
        : null,
    [directionsClinic, clinicsWithLiveDistance]
  );

  // Auto-scroll modals into view when opened so they are never lost off-screen in iframes
  useEffect(() => {
    if (activeDirectionsClinic && directionsModalRef.current) {
      directionsModalRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeDirectionsClinic]);

  useEffect(() => {
    if (referralMessage && referralModalRef.current) {
      referralModalRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [referralMessage]);

  // Enrich selected clinic details (phone, full hours, website) on-demand via Google Places
  useEffect(() => {
    if (!selectedClinic || selectedClinic.source !== 'google' || sdkStatus !== 'ready') return;
    if (selectedClinic.phone && selectedClinic.websiteUrl) return;

    let cancelled = false;
    enrichClinicPlaceDetails(selectedClinic, language, googleMapsRef.current).then(
      async (enrichedRaw) => {
        if (cancelled) return;
        const [enriched] = await localizeClinicList([enrichedRaw], language);
        if (cancelled || !enriched) return;
        if (
          enriched.phone !== selectedClinic.phone ||
          enriched.openingHours !== selectedClinic.openingHours ||
          enriched.websiteUrl !== selectedClinic.websiteUrl ||
          enriched.address !== selectedClinic.address
        ) {
          setSelectedClinic(enriched);
          setClinics((prev) => prev.map((c) => (c.id === enriched.id ? enriched : c)));
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [selectedClinic, sdkStatus, language]);

  // Filter & Sort clinics using exact live-location distances
  const filteredClinics = clinicsWithLiveDistance.filter((clinic) => {
    const matchCategory = selectedCategory === '전체' || clinic.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    if (!query) return matchCategory;
    const matchSearch =
      clinicName(clinic).toLowerCase().includes(query) ||
      clinic.address.toLowerCase().includes(query) ||
      clinicCategory(clinic.category).toLowerCase().includes(query) ||
      clinicDoctor(clinic.doctorInfo || '').toLowerCase().includes(query) ||
      clinic.tags.some(
        (tag) => tag.toLowerCase().includes(query) || clinicTag(tag).toLowerCase().includes(query)
      );
    return matchCategory && matchSearch;
  });

  const sortedClinics = [...filteredClinics].sort((a, b) => {
    if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
    if (sortBy === 'rating') return b.rating - a.rating;
    if (sortBy === 'reviews') return b.reviewsCount - a.reviewsCount;
    return 0;
  });

  // Select a clinic from the map -> highlight card in purple + auto-scroll recommendation panel
  const handleSelectClinicFromMap = useCallback(
    (clinic: CareClinic) => {
      setSelectedCategory((prevCat) =>
        prevCat !== '전체' && clinic.category !== prevCat ? '전체' : prevCat
      );
      setSearchQuery((prevQuery) => {
        const q = prevQuery.toLowerCase().trim();
        if (!q) return prevQuery;
        const matches =
          clinicName(clinic).toLowerCase().includes(q) ||
          clinic.address.toLowerCase().includes(q);
        return matches ? prevQuery : '';
      });

      setSelectedClinic(clinic);
      setScrollRequest({ clinicId: clinic.id, nonce: Date.now() });

      const map = mapInstanceRef.current;
      if (map) {
        map.panTo({ lat: clinic.lat, lng: clinic.lng });
        const currentZoom = map.getZoom() ?? 14;
        if (currentZoom < 15) {
          map.setZoom(15);
        }
      }
    },
    [clinicName]
  );

  // Select a clinic by clicking its card in the recommendation list
  const handleSelectClinicFromCard = (clinic: CareClinic) => {
    setSelectedClinic(clinic);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo({ lat: clinic.lat, lng: clinic.lng });
      const currentZoom = mapInstanceRef.current.getZoom() ?? 14;
      if (currentZoom < 15) {
        mapInstanceRef.current.setZoom(15);
      }
    }
  };

  // Helper to re-fit bounds and ensure circle is immediately visible on resize or maximize
  const stabilizeMapViewportAndCircle = useCallback(() => {
    const curMap = mapInstanceRef.current;
    const curMaps = googleMapsRef.current;
    if (!curMap || !curMaps || !searchCenterCoords) return;

    curMaps.event.trigger(curMap, 'resize');

    const dLat = radiusKm / 111.32;
    const cosLat = Math.max(0.15, Math.cos((searchCenterCoords.lat * Math.PI) / 180));
    const dLng = radiusKm / (111.32 * cosLat);

    const bounds = new curMaps.LatLngBounds();
    bounds.extend({ lat: searchCenterCoords.lat - dLat, lng: searchCenterCoords.lng - dLng });
    bounds.extend({ lat: searchCenterCoords.lat + dLat, lng: searchCenterCoords.lng + dLng });

    curMap.fitBounds(bounds, { top: 68, right: 52, bottom: 96, left: 48 });

    if (radiusCircleRef.current) {
      radiusCircleRef.current.setCenter(searchCenterCoords);
      radiusCircleRef.current.setRadius(radiusKm * 1000);
      radiusCircleRef.current.setMap(curMap);
      radiusCircleRef.current.setVisible?.(true);
    }
  }, [searchCenterCoords, radiusKm]);

  // Mount & synchronize interactive Google Map instance
  const activeMapContainerRef = isFullscreen ? fullscreenMapContainerRef : mapContainerRef;

  useEffect(() => {
    if (sdkStatus !== 'ready' || !googleMapsRef.current || !searchCenterCoords) {
      return;
    }

    const container = activeMapContainerRef.current;
    if (!container) return;

    const maps = googleMapsRef.current;

    // Clean up previous overlays, circle & route polylines
    overlaysRef.current.forEach((ov) => ov.setMap(null));
    overlaysRef.current = [];
    if (radiusCircleRef.current) {
      radiusCircleRef.current.setMap(null);
      radiusCircleRef.current = null;
    }
    routePolylinesRef.current.forEach((poly) => poly.setMap(null));
    routePolylinesRef.current = [];

    const map = new maps.Map(container, {
      center: activeSelectedClinic
        ? { lat: activeSelectedClinic.lat, lng: activeSelectedClinic.lng }
        : searchCenterCoords,
      zoom: 14,
      styles: mapTheme === 'dark' ? GOOGLE_MAP_DARK_STYLES : GOOGLE_MAP_LIGHT_STYLES,
      disableDefaultUI: true,
      clickableIcons: true,
      gestureHandling: 'greedy',
      backgroundColor: mapTheme === 'dark' ? '#0f172a' : '#f8fafc',
      internalUsageAttributionIds: ['gmp_git_agentskills_v1'],
    });

    mapInstanceRef.current = map;

    // Force fittedBoundsKeyRef re-evaluation for newly mounted container
    fittedBoundsKeyRef.current = '';

    const dragEndListener = map.addListener('dragend', () => {
      const current = map.getCenter();
      if (!current) return;
      const movedKm = computeExactDistanceKm(
        searchCenterCoords.lat,
        searchCenterCoords.lng,
        current.lat(),
        current.lng()
      );
      if (movedKm >= Math.max(radiusKm * 0.6, 0.5)) {
        setPannedCenter({ lat: current.lat(), lng: current.lng() });
      } else {
        setPannedCenter(null);
      }
    });

    // Clicking a native Google Maps POI icon that matches a listed clinic highlights & scrolls to its card
    const mapClickListener = map.addListener('click', (event) => {
      if (!event?.placeId) return;
      const matched = clinicsRef.current.find((c) => c.placeId === event.placeId);
      if (matched) {
        event.stop?.();
        handleSelectClinicFromMap(matched);
      }
    });

    // Observe container dimensions with ResizeObserver (critical for iframes/Imweb & fullscreen modal expansion)
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
            stabilizeMapViewportAndCircle();
          }
        }
      });
      resizeObserver.observe(container);
    }

    // Schedule progressive triggers to guarantee layout stabilization without user interaction
    const timers = [
      setTimeout(stabilizeMapViewportAndCircle, 30),
      setTimeout(stabilizeMapViewportAndCircle, 100),
      setTimeout(stabilizeMapViewportAndCircle, 250),
      setTimeout(stabilizeMapViewportAndCircle, 500),
    ];

    return () => {
      timers.forEach(clearTimeout);
      resizeObserver?.disconnect();
      dragEndListener.remove();
      mapClickListener.remove();
      overlaysRef.current.forEach((ov) => ov.setMap(null));
      overlaysRef.current = [];
      if (radiusCircleRef.current) {
        radiusCircleRef.current.setMap(null);
        radiusCircleRef.current = null;
      }
      routePolylinesRef.current.forEach((poly) => poly.setMap(null));
      routePolylinesRef.current = [];
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullscreen, sdkStatus, searchCenterCoords]);

  // Apply Light/Dark Google Map styles dynamically
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setOptions({
      styles: mapTheme === 'dark' ? GOOGLE_MAP_DARK_STYLES : GOOGLE_MAP_LIGHT_STYLES,
      backgroundColor: mapTheme === 'dark' ? '#0f172a' : '#f8fafc',
    });
  }, [mapTheme]);

  // Draw visual search-radius circle (100 m .. 10 km) & frame map viewport to selected search area
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = googleMapsRef.current;
    if (sdkStatus !== 'ready' || !map || !maps || !searchCenterCoords) return;

    if (radiusCircleRef.current) {
      radiusCircleRef.current.setMap(null);
      radiusCircleRef.current = null;
    }

    if (maps.Circle) {
      radiusCircleRef.current = new maps.Circle({
        map,
        center: searchCenterCoords,
        radius: radiusKm * 1000,
        strokeColor: '#9333ea',
        strokeOpacity: 0.85,
        strokeWeight: 2.5,
        fillColor: '#a855f7',
        fillOpacity: 0.14,
        clickable: false,
        zIndex: 20,
      });
    }

    const dLat = radiusKm / 111.32;
    const cosLat = Math.max(0.15, Math.cos((searchCenterCoords.lat * Math.PI) / 180));
    const dLng = radiusKm / (111.32 * cosLat);

    const bounds = new maps.LatLngBounds();
    bounds.extend({ lat: searchCenterCoords.lat - dLat, lng: searchCenterCoords.lng - dLng });
    bounds.extend({ lat: searchCenterCoords.lat + dLat, lng: searchCenterCoords.lng + dLng });

    const maxAllowedZoom = radiusKm <= 0.1 ? 18 : radiusKm <= 0.5 ? 16 : 15;

    const fitAndHighlight = () => {
      const curM = mapInstanceRef.current;
      const curG = googleMapsRef.current;
      if (!curM || !curG) return;
      curG.event.trigger(curM, 'resize');
      curM.fitBounds(bounds, { top: 68, right: 52, bottom: 96, left: 48 });
      if (radiusCircleRef.current) {
        radiusCircleRef.current.setCenter(searchCenterCoords);
        radiusCircleRef.current.setRadius(radiusKm * 1000);
        radiusCircleRef.current.setMap(curM);
        radiusCircleRef.current.setVisible?.(true);
      }
      const z = curM.getZoom();
      if (z !== undefined && z > maxAllowedZoom) {
        curM.setZoom(maxAllowedZoom);
      }
    };

    fitAndHighlight();
    const t1 = setTimeout(fitAndHighlight, 60);
    const t2 = setTimeout(fitAndHighlight, 180);
    const t3 = setTimeout(fitAndHighlight, 380);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      if (radiusCircleRef.current) {
        radiusCircleRef.current.setMap(null);
        radiusCircleRef.current = null;
      }
    };
  }, [searchCenterCoords, radiusKm, sdkStatus, isFullscreen]);

  // Render custom HTML markers (pulsing live user location + search center + purple clinic pills) on Google Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = googleMapsRef.current;
    if (sdkStatus !== 'ready' || !map || !maps || !searchCenterCoords) return;

    overlaysRef.current.forEach((ov) => ov.setMap(null));
    overlaysRef.current = [];

    // 1. User's LIVE Location Pulsing Marker (anchored strictly to liveUserCoords)
    const livePinPosition = liveUserCoords ?? searchCenterCoords;
    const userPinHtml = `
      <div class="relative w-8 h-8 flex items-center justify-center" title="${escapeHtml(
        isKo ? '내 실시간 위치' : 'Your Live Location'
      )}">
        <span class="absolute inset-0 rounded-full bg-purple-500/45 animate-clinic-user-ping"></span>
        <div class="w-3.5 h-3.5 rounded-full bg-purple-600 border-[2.5px] border-white shadow-[0_0_12px_rgba(147,51,234,0.85)] relative z-10"></div>
      </div>
    `;
    const userOverlay = createHtmlMapPin(maps, map, {
      position: livePinPosition,
      html: userPinHtml,
      anchor: 'center',
      zIndex: 60,
    });
    overlaysRef.current.push(userOverlay);

    // 1b. If searching a custom area away from live location, mark the search center inside the circle
    if (
      locationMode === 'search' &&
      liveUserCoords &&
      computeExactDistanceKm(
        liveUserCoords.lat,
        liveUserCoords.lng,
        searchCenterCoords.lat,
        searchCenterCoords.lng
      ) > 0.05
    ) {
      const searchCenterHtml = `
        <div class="w-3 h-3 rounded-full bg-indigo-600 border-2 border-white shadow-[0_2px_8px_rgba(79,70,229,0.7)]"></div>
      `;
      const searchCenterOverlay = createHtmlMapPin(maps, map, {
        position: searchCenterCoords,
        html: searchCenterHtml,
        anchor: 'center',
        zIndex: 45,
      });
      overlaysRef.current.push(searchCenterOverlay);
    }

    // 2. Clinic Purple Pill Markers (Clicking highlights purple card + scrolls recommendation panel)
    sortedClinics.forEach((clinic) => {
      const isSelected = activeSelectedClinic?.id === clinic.id;
      const rawDisplayName = clinicName(clinic)
        .replace('이비인후과의원', '')
        .replace('이비인후과', '')
        .replace('청각전문센터', '청각센터')
        .replace('청각재활클리닉', '재활클리닉')
        .trim();
      const pinTitle = rawDisplayName.split(/\s+[|\-–—]\s+/)[0]?.trim() || rawDisplayName;
      const truncated =
        pinTitle.length > 24 ? `${pinTitle.slice(0, 23)}…` : pinTitle;
      const safeLabel = escapeHtml(truncated || clinicName(clinic));
      const ratingLabel = clinic.rating > 0 ? `★ ${clinic.rating}` : isKo ? '예약' : 'Book';

      const markerHtml = `
        <div class="flex flex-col items-center relative cursor-pointer select-none transition-all duration-200 drop-shadow-[0_4px_10px_rgba(147,51,234,0.45)] hover:scale-110 hover:-translate-y-1 hover:drop-shadow-[0_8px_18px_rgba(147,51,234,0.65)] hover:z-50 ${
          isSelected
            ? 'scale-115 -translate-y-1.5 drop-shadow-[0_10px_24px_rgba(126,34,206,0.8)] z-50'
            : ''
        }">
          <div class="inline-flex items-center gap-1.25 text-white px-3 py-1.25 rounded-full text-[11px] font-extrabold tracking-tight whitespace-nowrap ${
            isSelected
              ? 'bg-purple-700 border-2 border-white ring-3 ring-purple-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
              : 'bg-purple-600 border-[1.5px] border-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
          }">
            <svg class="shrink-0" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${safeLabel}</span>
            <span class="text-[9.5px] opacity-95 bg-black/25 px-1.5 py-0.5 rounded-full ml-0.5">${escapeHtml(
              ratingLabel
            )}</span>
          </div>
          <div class="w-0 h-0 border-x-[5px] border-x-transparent border-t-[5px] -mt-px ${
            isSelected ? 'border-t-purple-700' : 'border-t-purple-600'
          }"></div>
        </div>
      `;

      const clinicOverlay = createHtmlMapPin(maps, map, {
        position: { lat: clinic.lat, lng: clinic.lng },
        html: markerHtml,
        anchor: 'bottom',
        zIndex: isSelected ? 1000 : 120,
        onClick: () => {
          handleSelectClinicFromMap(clinic);
        },
      });
      overlaysRef.current.push(clinicOverlay);
    });
  }, [
    sortedClinics,
    activeSelectedClinic,
    liveUserCoords,
    searchCenterCoords,
    locationMode,
    sdkStatus,
    clinicName,
    isKo,
    isFullscreen,
    handleSelectClinicFromMap,
  ]);

  // Draw live Google Routes API polyline from LIVE location when Directions modal opens
  useEffect(() => {
    const map = mapInstanceRef.current;
    const maps = googleMapsRef.current;

    routePolylinesRef.current.forEach((poly) => poly.setMap(null));
    routePolylinesRef.current = [];
    setRouteSummary(null);

    const routeOrigin = liveUserCoords ?? searchCenterCoords;
    if (!activeDirectionsClinic || !routeOrigin || sdkStatus !== 'ready' || !map || !maps) {
      return;
    }

    let cancelled = false;
    computeLiveDrivingRoute({
      maps,
      map,
      origin: routeOrigin,
      destination: { lat: activeDirectionsClinic.lat, lng: activeDirectionsClinic.lng },
      language,
    }).then((res) => {
      if (cancelled || !res) {
        return;
      }
      routePolylinesRef.current = res.polylines;
      if (res.distanceText && res.durationText) {
        setRouteSummary({
          distance: res.distanceText,
          duration: res.durationText,
        });
      }
    });

    return () => {
      cancelled = true;
      routePolylinesRef.current.forEach((poly) => poly.setMap(null));
      routePolylinesRef.current = [];
    };
  }, [activeDirectionsClinic, liveUserCoords, searchCenterCoords, sdkStatus, language]);

  const handleZoomIn = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setZoom((map.getZoom() ?? 14) + 1);
  };

  const handleZoomOut = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.setZoom(Math.max((map.getZoom() ?? 14) - 1, 3));
  };

  const handleRecenter = () => {
    if (!searchCenterCoords) return;
    if (mapInstanceRef.current) {
      fittedBoundsKeyRef.current = '';
      mapInstanceRef.current.panTo(searchCenterCoords);
      const targetZoom =
        radiusKm <= 0.1 ? 18 : radiusKm <= 0.5 ? 16 : radiusKm <= 1 ? 15 : radiusKm <= 3 ? 14 : 13;
      mapInstanceRef.current.setZoom(targetZoom);
      setPannedCenter(null);
    }
  };

  const handleRefreshMyGps = async () => {
    setLoading(true);
    setLocationMode('live');
    setGlobalLocationInput('');
    const resolved = await resolveGlobalUserLocation(language);
    const resolvedSource: 'gps' | 'ip' | 'timezone' =
      resolved.source === 'gps' ? 'gps' : resolved.source === 'ip' ? 'ip' : 'timezone';
    const nextCoords = { lat: resolved.lat, lng: resolved.lng };

    setLiveUserCoords(nextCoords);
    setLiveLocationSource(resolvedSource);
    setLiveAccuracyMeters(resolved.accuracyMeters ?? null);
    if (resolved.label) {
      setLiveLocationLabel(resolved.label);
      setSearchLocationLabel(resolved.label);
    }
    setGpsError(resolved.errorMessage ?? null);
    fittedBoundsKeyRef.current = '';
    setSearchCenterCoords(nextCoords);
    await loadClinicsForLocation(nextCoords.lat, nextCoords.lng, radiusKm, true);
  };

  const handleGlobalLocationSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalLocationInput.trim();
    if (!q) return;

    // Non-blockingly refresh live GPS if not yet acquired so distance from live location is as accurate as possible
    if (liveLocationSourceRef.current !== 'gps') {
      resolveGlobalUserLocation(language).then((resolved) => {
        if (resolved.source === 'gps') {
          setLiveUserCoords({ lat: resolved.lat, lng: resolved.lng });
          setLiveLocationSource('gps');
          setGpsError(null);
        }
      });
    }

    setSearchingLocation(true);
    try {
      const maps = sdkStatus === 'ready' ? googleMapsRef.current : null;
      const geocoded = await geocodeGlobalQuery(q, language, maps);
      if (geocoded) {
        fittedBoundsKeyRef.current = '';
        setLocationMode('search');
        setSearchCenterCoords({ lat: geocoded.lat, lng: geocoded.lng });
        setSearchLocationLabel(geocoded.formattedAddress);
        setSelectedClinic(null);
      }
    } finally {
      setSearchingLocation(false);
    }
  };

  const handleSearchPannedArea = () => {
    if (!pannedCenter) return;
    fittedBoundsKeyRef.current = '';
    setLocationMode('search');
    setSearchLocationLabel('');
    setSearchCenterCoords(pannedCenter);
    setSelectedClinic(null);
    setPannedCenter(null);
  };

  const requestReferral = async (clinic: CareClinic) => {
    if (!participantId) {
      setReferralMessage(
        isKo
          ? '검진자 등록을 먼저 완료해주세요.'
          : 'Please register participant demographics first.'
      );
      return;
    }
    setReferralSaving(true);
    setReferralMessage(null);
    try {
      const careInstitutionId =
        clinic.source === 'partner' && UUID_REGEX.test(clinic.id) ? clinic.id : null;
      const placeNote = clinic.placeId ? ` [Google Place ID: ${clinic.placeId}]` : '';
      await createParticipantReferral({
        participantId,
        careInstitutionId,
        reason: `Participant requested contact/referral for ${clinicName(clinic)} (${clinic.address})${placeNote}.`,
      });
      setReferralMessage(
        isKo
          ? `${clinicName(clinic)}에 전문 상담 및 예약 의뢰가 정상 접수되었습니다. 담당 전문의료진이 확인 후 연락드립니다.`
          : `Consultation and appointment referral for ${clinicName(clinic)} has been submitted. The clinical team will contact you shortly.`
      );
    } catch (error) {
      console.error('Referral request failed:', error);
      setReferralMessage(
        isKo
          ? '예약 의뢰 전송 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.'
          : 'An error occurred while sending referral request. Please try again.'
      );
    } finally {
      setReferralSaving(false);
    }
  };

  const buildGoogleDirectionsUrl = (clinic: CareClinic) => {
    const dest = `${clinic.lat},${clinic.lng}`;
    const routeOrigin = liveUserCoords ?? searchCenterCoords;
    const originParam = routeOrigin
      ? `&origin=${encodeURIComponent(`${routeOrigin.lat},${routeOrigin.lng}`)}`
      : '';
    const placeParam = clinic.placeId
      ? `&destination_place_id=${encodeURIComponent(clinic.placeId)}`
      : '';
    return `https://www.google.com/maps/dir/?api=1${originParam}&destination=${encodeURIComponent(
      dest
    )}${placeParam}&travelmode=driving`;
  };

  const buildGooglePlaceUrl = (clinic: CareClinic) =>
    clinic.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${clinicName(clinic)} ${clinic.address}`
    )}${clinic.placeId ? `&query_place_id=${encodeURIComponent(clinic.placeId)}` : ''}`;

  const embedZoom =
    radiusKm <= 0.1
      ? 18
      : radiusKm <= 0.5
      ? 16
      : radiusKm <= 1
      ? 15
      : radiusKm <= 3
      ? 14
      : radiusKm <= 5
      ? 13
      : 12;

  const embedMapUrl = (() => {
    const hl = language === 'zh' ? 'zh-CN' : language;
    if (activeSelectedClinic) {
      const q = `${activeSelectedClinic.lat},${activeSelectedClinic.lng} (${clinicName(activeSelectedClinic)})`;
      return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&ie=UTF8&iwloc=&output=embed&hl=${encodeURIComponent(hl)}`;
    }
    if (searchCenterCoords) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(
        `${searchCenterCoords.lat},${searchCenterCoords.lng}`
      )}&z=${embedZoom}&ie=UTF8&iwloc=&output=embed&hl=${encodeURIComponent(hl)}`;
    }
    return `https://maps.google.com/maps?q=ENT+Audiology+Clinic&z=12&output=embed&hl=${encodeURIComponent(hl)}`;
  })();

  // Anything other than a real OS/browser fix (Google IP-based or timezone region) is approximate
  const isApproximateLocation = liveLocationSource === 'ip' || liveLocationSource === 'timezone';
  const approxAccuracyLabel =
    liveAccuracyMeters && liveAccuracyMeters > 0
      ? liveAccuracyMeters >= 1000
        ? `${Math.round(liveAccuracyMeters / 1000)} km`
        : `${Math.round(liveAccuracyMeters)} m`
      : null;

  const activeAreaLabel =
    locationMode === 'search'
      ? searchLocationLabel ||
        (searchCenterCoords
          ? `${searchCenterCoords.lat.toFixed(2)}°, ${searchCenterCoords.lng.toFixed(2)}°`
          : isKo ? '위치 확인 중...' : 'Locating...')
      : liveLocationLabel ||
        (liveUserCoords
          ? `${liveUserCoords.lat.toFixed(2)}°, ${liveUserCoords.lng.toFixed(2)}°`
          : isKo ? '위치 확인 중...' : 'Locating...');

  const renderClinicCard = (clinic: CareClinic, viewMode: 'inline' | 'fullscreen') => {
    const isSelected = activeSelectedClinic?.id === clinic.id;
    const theme = getCategoryTheme(clinic.category);
    const refMap = viewMode === 'fullscreen' ? fullscreenCardRefs : inlineCardRefs;
    const routeMetric = distanceOriginKey
      ? routeMetricsByKey[`${distanceOriginKey}->${clinic.id}`]
      : undefined;

    return (
      <div
        key={clinic.id}
        ref={(el) => {
          refMap.current[clinic.id] = el;
        }}
        onClick={() => handleSelectClinicFromCard(clinic)}
        className={`rounded-2xl p-4 sm:p-5 border-2 transition-all duration-200 cursor-pointer space-y-3 relative group bg-white ${
          isSelected
            ? 'border-purple-600 ring-2 ring-purple-600/30 shadow-xl shadow-purple-600/15'
            : 'border-slate-200 hover:border-purple-300 hover:shadow-md'
        } text-slate-900`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  isSelected
                    ? 'bg-purple-100 text-purple-800 border-purple-300 shadow-xs'
                    : `${theme.badgeBg} ${theme.badgeText}`
                }`}
              >
                {clinicCategory(clinic.category)}
              </span>
              <span
                className="text-xs font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200/80"
                title={
                  routeMetric?.isRoadRoute
                    ? isKo
                      ? `내 실시간 위치(${liveLocationLabel || 'GPS'}) 기준 도로 주행 거리`
                      : `Exact road distance from your live location (${liveLocationLabel || 'GPS'})`
                    : isKo
                    ? `내 실시간 위치(${liveLocationLabel || 'GPS'}) 기준 정확한 거리`
                    : `Exact distance from your live location (${liveLocationLabel || 'GPS'})`
                }
              >
                {formatDistanceLabel(clinic.distanceKm)}
                {routeMetric?.durationText ? ` • ${routeMetric.durationText}` : ''}
              </span>
              {clinic.isOpenNow === true && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200">
                  {isKo ? '영업중' : 'Open'}
                </span>
              )}
              {clinic.source === 'partner' && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-purple-100 text-purple-800 border-purple-200">
                  {isKo ? '협약기관' : 'Partner'}
                </span>
              )}
            </div>
            <h3
              className={`text-sm sm:text-base font-black transition-colors leading-snug ${
                isSelected ? 'text-purple-900' : 'text-slate-900 group-hover:text-purple-700'
              }`}
            >
              {clinicName(clinic)}
            </h3>
            <p className="text-xs font-medium leading-relaxed text-slate-500">
              {clinic.address}
            </p>
          </div>

          <div className="flex items-center gap-1 text-xs font-black px-2 py-1 rounded-xl shrink-0 border text-amber-800 bg-amber-50 border-amber-200 shadow-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>{clinic.rating}</span>
            {clinic.reviewsCount > 0 && (
              <span className="text-[10px] text-slate-500 font-bold">({clinic.reviewsCount})</span>
            )}
          </div>
        </div>

        {(clinic.doctorInfo || clinic.openingHours) && (
          <div
            className={`p-2.5 rounded-xl text-xs space-y-1 border ${
              isSelected ? 'bg-purple-50/60 border-purple-200' : 'bg-slate-50 border-slate-200'
            }`}
          >
            {clinic.doctorInfo && (
              <p className="font-bold text-[11px] leading-tight text-slate-800">
                {clinicDoctor(clinic.doctorInfo)}
              </p>
            )}
            {clinic.openingHours && (
              <p className="text-[10px] flex items-center gap-1 font-medium text-slate-500">
                <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                <span className="truncate">{clinicHours(clinic.openingHours)}</span>
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {clinic.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                isSelected
                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              #{clinicTag(tag)}
            </span>
          ))}
        </div>

        {/* Action Buttons: Call / Details, Directions, Book */}
        <div
          className={`grid grid-cols-3 gap-1.5 pt-2 border-t ${
            isSelected ? 'border-purple-100' : 'border-slate-100'
          }`}
        >
          {clinic.phone ? (
            <a
              href={`tel:${clinic.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="py-2 px-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1 transition cursor-pointer bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
              title={`${trText('Tel', '전화')}: ${clinic.phone}`}
            >
              <Phone className="w-3.5 h-3.5 text-purple-600" />
              <span>{trText('Call', '전화')}</span>
            </a>
          ) : (
            <a
              href={clinic.websiteUrl || buildGooglePlaceUrl(clinic)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="py-2 px-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1 transition cursor-pointer bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
              title={trText('View Details on Google Maps', 'Google 지도 상세 보기')}
            >
              <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
              <span>{trText('Details', '상세정보')}</span>
            </a>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleSelectClinicFromCard(clinic);
              setDirectionsClinic(clinic);
            }}
            className={`py-2 px-2 rounded-xl border text-xs font-black flex items-center justify-center gap-1 transition cursor-pointer ${
              isSelected
                ? 'bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-700'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
            }`}
          >
            <Navigation className="w-3.5 h-3.5 text-purple-600" />
            <span>{trText('Directions', '길찾기')}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void requestReferral(clinic);
            }}
            className="py-2 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1 transition cursor-pointer shadow-md bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/25 active:scale-95"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{referralSaving ? trText('Booking...', '접수중') : trText('Book', '예약')}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 animate-fade-in relative z-10">
      {/* Sleek Top Banner & Location Bar (Compact, eliminates top empty space) */}
      <div className="bg-white rounded-2xl px-5 py-3 border border-slate-200 shadow-md text-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200 shrink-0">
            {t.labels.stepNumber.replace('{step}', '5').replace('{total}', '6')}
          </span>
          <h1 className="text-base sm:text-lg font-black text-slate-900 truncate">
            {t.banners.step6Title}
          </h1>
          {sdkStatus === 'ready' && dataProvider === 'google' && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              <span>Google Maps Live</span>
            </span>
          )}
        </div>

        {/* Location Info & GPS Reset Button */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600 min-w-0 ml-auto">
          <MapPin className="w-3.5 h-3.5 text-purple-600 shrink-0" />
          <span className="text-slate-800 truncate min-w-0 max-w-45 sm:max-w-xs md:max-w-sm">
            {activeAreaLabel} • <strong className="text-purple-700 font-black">{formatRadiusLabel(radiusKm)}</strong>
          </span>
          <button
            type="button"
            onClick={() => void handleRefreshMyGps()}
            className="text-xs text-purple-700 hover:text-purple-900 font-bold flex items-center gap-1 cursor-pointer bg-purple-50 hover:bg-purple-100 px-2.5 py-1 rounded-lg border border-purple-200 transition shrink-0"
            title={t.labels.resetLocation}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">{t.labels.resetLocation}</span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: LEFT = Controls & Recommendation Panel, RIGHT = Google Map Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Controls + Nearby Clinics List */}
        <div className="lg:col-span-5 xl:col-span-5 flex flex-col space-y-3 min-w-0">
          {/* Compact Filter Box */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-md space-y-3">
            {/* Row 1: Search clinics / Worldwide City Search */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder={
                    isKo
                      ? '기관명, 진료과목 필터...'
                      : 'Filter clinics by name or specialty...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600 focus:ring-1 focus:ring-purple-200 font-medium transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Worldwide City/Address Search Form */}
              <form onSubmit={handleGlobalLocationSearch} className="flex items-center gap-1 shrink-0">
                <input
                  type="text"
                  value={globalLocationInput}
                  onChange={(e) => setGlobalLocationInput(e.target.value)}
                  placeholder={trText('City/address...', '도시/주소...')}
                  className="w-28 sm:w-32 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-600 font-medium"
                />
                <button
                  type="submit"
                  disabled={searchingLocation}
                  className="px-2.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {searchingLocation ? '...' : trText('Go', '이동')}
                </button>
              </form>
            </div>

            {/* Row 2: Search Radius Selector Pills */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none">
              <span className="text-[11px] font-black text-slate-500 shrink-0 mr-1">
                {trText('Radius:', '반경:')}
              </span>
              {RADIUS_OPTIONS.map((opt) => {
                const isActive = radiusKm === opt.valueKm;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setRadiusKm(opt.valueKm)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer shrink-0 border ${
                      isActive
                        ? 'bg-purple-600 text-white border-purple-600 font-black shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-purple-300 hover:text-purple-700 hover:bg-purple-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Row 3: Category Filters with Counts */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                const count =
                  cat === '전체'
                    ? clinicsWithLiveDistance.length
                    : clinicsWithLiveDistance.filter((c) => c.category === cat).length;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition shrink-0 cursor-pointer border flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs font-black'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:text-purple-700 hover:bg-purple-50'
                    }`}
                  >
                    <span>{clinicCategory(cat)}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-purple-800 text-purple-100' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Row 4: Sorting & Clinic Count Summary */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-1 text-slate-500 font-bold">
                <span>{trText('Sort:', '정렬:')}</span>
                <div className="inline-flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSortBy('distance')}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      sortBy === 'distance'
                        ? 'bg-purple-600 text-white font-black shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {trText('Distance', '거리순')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('rating')}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      sortBy === 'rating'
                        ? 'bg-purple-600 text-white font-black shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {trText('Rating', '평점순')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('reviews')}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      sortBy === 'reviews'
                        ? 'bg-purple-600 text-white font-black shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {trText('Reviews', '리뷰순')}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-black text-slate-900">
                <span>{trText('Nearby Clinics', '주변 기관')}</span>
                <span className="bg-purple-600 text-white text-[11px] font-black px-2 py-0.2 rounded-full shadow-xs">
                  {sortedClinics.length}
                  {isKo ? '곳' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Clinic Cards Scroll List */}
          <div
            ref={inlineListRef}
            className="relative h-132.5 lg:h-142.5 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-slate-300"
          >
            {loading ? (
              <div className="bg-white p-12 rounded-3xl border border-slate-200 shadow-md text-center space-y-3 animate-pulse">
                <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-black text-slate-900">{t.labels.loading}</p>
              </div>
            ) : sortedClinics.length === 0 ? (
              <div className="bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4 my-2 text-slate-800">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shadow-xs">
                  <Building2 className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                    {trText(
                      `No clinics found within ${formatRadiusLabel(radiusKm)}`,
                      `반경 ${formatRadiusLabel(radiusKm)} 이내 검색된 기관이 없습니다`
                    )}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed max-w-sm mx-auto">
                    {trText(
                      `There are no verified hearing care or ENT clinics within ${formatRadiusLabel(radiusKm)} of this location. Try expanding your search radius to find nearby specialists.`,
                      `현재 위치 기준 반경 ${formatRadiusLabel(radiusKm)} 이내에 등록된 전문기관이 없습니다. 반경을 넓혀 주변 기관을 확인해보세요.`
                    )}
                  </p>
                </div>
                {radiusKm < 10 && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-bold text-slate-400 mb-2.5">
                      {trText('Expand your search radius:', '검색 반경 넓히기:')}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {RADIUS_OPTIONS.filter((o) => o.valueKm > radiusKm)
                        .slice(0, 3)
                        .map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setRadiusKm(opt.valueKm)}
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-black rounded-xl transition cursor-pointer shadow-xs hover:shadow-md"
                          >
                            {trText(`Try ${opt.label}`, `${opt.label} 반경 검색`)}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
                {selectedCategory !== '전체' && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('전체')}
                      className="text-xs font-bold text-purple-700 hover:text-purple-800 underline cursor-pointer"
                    >
                      {trText('Show all clinic categories', '모든 카테고리 보기')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              sortedClinics.map((clinic) => renderClinicCard(clinic, 'inline'))
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Interactive Google Map Preview */}
        <div className="lg:col-span-7 xl:col-span-7 min-w-0 h-170 lg:h-182.5 bg-slate-50 rounded-3xl border border-slate-200 shadow-xl relative overflow-hidden flex flex-col">
          {/* Map Top Floating Header / Controls */}
          <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            <div className="bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-slate-200 text-xs font-black text-slate-900 flex items-center gap-2 shadow-lg pointer-events-auto">
              <MapPin className="w-4 h-4 text-purple-600 shrink-0" />
              <span>{trText('Google Hearing Care Map', 'Google 청각케어 지도')}</span>
              <span className="text-[11px] font-bold text-purple-700 px-2 py-0.5 rounded-md bg-purple-50 border border-purple-200">
                {formatRadiusLabel(radiusKm)}
              </span>
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              {sdkStatus === 'ready' && (
                <button
                  type="button"
                  onClick={() => setMapTheme(mapTheme === 'dark' ? 'voyager' : 'dark')}
                  className="bg-white/95 backdrop-blur-md px-3 py-2 rounded-2xl border border-slate-200 text-xs font-bold text-slate-700 hover:text-slate-900 flex items-center gap-1.5 shadow-md transition cursor-pointer"
                  title={trText('Toggle Map Theme', '지도 모드 변경 (다크/일반)')}
                >
                  <Layers className="w-3.5 h-3.5 text-purple-600" />
                  <span className="hidden sm:inline">
                    {mapTheme === 'dark'
                      ? trText('Dark Map', '다크 지도')
                      : trText('Standard Map', '일반 지도')}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-2xl border border-purple-500 text-xs font-black flex items-center gap-1.5 shadow-md shadow-purple-600/30 transition cursor-pointer active:scale-95"
                title={trText('Expand Map Fullscreen', '지도를 전체 화면으로 크게 보기')}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{trText('Full Screen', '전체 화면')}</span>
              </button>
            </div>
          </div>

          {/* Floating "Search This Area" Pill when Google Map is dragged */}
          {sdkStatus === 'ready' && pannedCenter && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
              <button
                type="button"
                onClick={handleSearchPannedArea}
                className="px-4 py-2 rounded-full bg-slate-900/95 hover:bg-purple-700 text-white text-xs font-black shadow-xl border border-white/20 flex items-center gap-1.5 transition cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-purple-300" />
                <span>{trText('Search this area', '이 지도 영역에서 재검색')}</span>
              </button>
            </div>
          )}

          {/* Google Map Canvas */}
          {sdkStatus === 'ready' ? (
            <div className="w-full h-full relative" ref={mapContainerRef} />
          ) : (
            <iframe
              title="Google Maps Clinic Preview"
              src={embedMapUrl}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}

          {/* Floating Zoom and Recenter Controls */}
          {sdkStatus === 'ready' && (
            <div className="absolute bottom-7 right-3.5 z-20 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleRecenter}
                className="w-10 h-10 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 text-slate-800 flex items-center justify-center shadow-lg hover:bg-slate-50 transition cursor-pointer"
                title={trText('Recenter Map', '검색 영역 중심으로 이동')}
              >
                <LocateFixed className="w-4 h-4 text-purple-600" />
              </button>
              <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl shadow-lg flex flex-col overflow-hidden">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="w-10 h-9 text-slate-800 hover:bg-slate-100 flex items-center justify-center transition border-b border-slate-200 cursor-pointer"
                  title={trText('Zoom In', '확대')}
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="w-10 h-9 text-slate-800 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                  title={trText('Zoom Out', '축소')}
                >
                  <Minus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Bottom Selected Clinic Quick Preview Overlay */}
          {activeSelectedClinic && (
            <div className="absolute bottom-7 left-3.5 right-16 sm:right-20 z-20 animate-fade-in pointer-events-auto">
              <div className="bg-white/95 backdrop-blur-xl p-3.5 sm:p-4 rounded-2xl border border-purple-200 shadow-xl flex items-center justify-between gap-3 text-slate-800">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
                      {clinicCategory(activeSelectedClinic.category)}
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold">
                      • {formatDistanceLabel(activeSelectedClinic.distanceKm)}
                    </span>
                    <span className="text-[10px] text-amber-600 font-bold">
                      ★ {activeSelectedClinic.rating}
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-slate-900 truncate">
                    {clinicName(activeSelectedClinic)}
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate">
                    {activeSelectedClinic.address}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {activeSelectedClinic.phone ? (
                    <a
                      href={`tel:${activeSelectedClinic.phone}`}
                      className="p-2 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition cursor-pointer flex items-center gap-1"
                      title={trText('Call Clinic', '전화 문의')}
                    >
                      <Phone className="w-3.5 h-3.5 text-purple-600" />
                      <span className="hidden sm:inline">{trText('Call', '전화')}</span>
                    </a>
                  ) : (
                    <a
                      href={buildGooglePlaceUrl(activeSelectedClinic)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition cursor-pointer flex items-center gap-1"
                      title="Google Maps"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-purple-600" />
                      <span className="hidden sm:inline">Maps</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setDirectionsClinic(activeSelectedClinic)}
                    className="p-2 sm:px-3 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-200 transition cursor-pointer flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5 text-purple-600" />
                    <span className="hidden sm:inline">{trText('Directions', '길찾기')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void requestReferral(activeSelectedClinic)}
                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black rounded-xl shadow-md shadow-purple-600/25 transition cursor-pointer"
                  >
                    {trText('Book', '예약')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* FULLSCREEN IMMERSIVE GOOGLE MAP MODAL (Portaled above Navbar z-40) */}
      {isFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-100 bg-[#07080e] flex flex-col">
            {/* Fullscreen Top Header Bar with Minimize Button */}
            <div className="h-14 bg-[#0c0e18] border-b border-zinc-800 px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-purple-900/60 border border-purple-500/50 flex items-center justify-center text-purple-300 shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black text-white truncate">
                    {trText(
                      'Google Maps — Nearby Hearing Care Clinics',
                      'Google Maps 주변 청각케어 전문기관 전체화면'
                    )}
                  </h3>
                  <p className="text-[11px] text-zinc-400 font-medium truncate">
                    {`${activeAreaLabel} • ${formatRadiusLabel(radiusKm)} (${sortedClinics.length}${
                      isKo ? '곳' : ' clinics'
                    })${
                      locationMode === 'search'
                        ? isKo
                          ? ` • 거리 기준: 내 실시간 위치${
                              liveLocationLabel ? ` (${liveLocationLabel})` : ''
                            }`
                          : ` • Distance from live location${
                              liveLocationLabel ? `: ${liveLocationLabel}` : ''
                            }`
                        : ''
                    }`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {sdkStatus === 'ready' && (
                  <button
                    type="button"
                    onClick={() => setMapTheme(mapTheme === 'dark' ? 'voyager' : 'dark')}
                    className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-purple-400" />
                    <span className="hidden sm:inline">
                      {mapTheme === 'dark'
                        ? trText('Dark Mode', '다크 모드')
                        : trText('Standard Map', '일반 모드')}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-1.5 shadow-lg shadow-purple-950/60 cursor-pointer transition active:scale-95"
                  title={trText('Minimize Map (Esc)', '화면 축소 (Esc)')}
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>{trText('Minimize', '화면 축소')}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 relative overflow-hidden flex flex-col md:flex-row">
              {/* Left Recommendation Drawer */}
              <div className="w-full md:w-88 lg:w-96 h-64 md:h-full bg-[#0c0e18]/95 backdrop-blur-xl border-b md:border-b-0 md:border-r border-zinc-800/80 flex flex-col z-20 shrink-0">
                <div className="p-3 border-b border-zinc-800/80 space-y-2.5">
                  <form onSubmit={handleGlobalLocationSearch} className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <Globe className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
                      <input
                        type="text"
                        placeholder={trText(
                          'Jump to any city or address...',
                          '전 세계 도시/주소 이동...'
                        )}
                        value={globalLocationInput}
                        onChange={(e) => setGlobalLocationInput(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white placeholder-zinc-500 font-medium focus:border-purple-500 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-black cursor-pointer"
                    >
                      {trText('Go', '이동')}
                    </button>
                  </form>

                  {/* Fullscreen Radius Selector Pills */}
                  <div className="flex flex-wrap items-center gap-1">
                    {RADIUS_OPTIONS.map((opt) => {
                      const isActive = radiusKm === opt.valueKm;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setRadiusKm(opt.valueKm)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer border ${
                            isActive
                              ? 'bg-purple-600 text-white border-purple-500 font-black'
                              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {categories.map((cat) => {
                      const isSelected = selectedCategory === cat;
                      const count =
                        cat === '전체'
                          ? clinicsWithLiveDistance.length
                          : clinicsWithLiveDistance.filter((c) => c.category === cat).length;

                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-purple-600 text-white font-black shadow-sm'
                              : 'bg-zinc-900 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-800'
                          }`}
                        >
                          <span>{clinicCategory(cat)}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                              isSelected
                                ? 'bg-purple-800 text-purple-100'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  ref={fullscreenListRef}
                  className="relative flex-1 overflow-y-auto p-3 space-y-2.5"
                >
                  {sortedClinics.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 text-center space-y-3.5 my-3 text-slate-800 shadow-xl">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shadow-xs">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                          {trText(
                            `No clinics found within ${formatRadiusLabel(radiusKm)}`,
                            `반경 ${formatRadiusLabel(radiusKm)} 이내 검색된 기관이 없습니다`
                          )}
                        </h4>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed">
                          {trText(
                            `Try expanding your search radius to find nearby specialists.`,
                            `반경을 넓혀 주변 전문기관을 찾아보세요.`
                          )}
                        </p>
                      </div>
                      {radiusKm < 10 && (
                        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                          {RADIUS_OPTIONS.filter((o) => o.valueKm > radiusKm)
                            .slice(0, 3)
                            .map((opt) => (
                              <button
                                key={opt.label}
                                type="button"
                                onClick={() => setRadiusKm(opt.valueKm)}
                                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-black rounded-xl transition cursor-pointer shadow-xs"
                              >
                                {trText(`Try ${opt.label}`, `${opt.label} 검색`)}
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    sortedClinics.map((clinic) => renderClinicCard(clinic, 'fullscreen'))
                  )}
                </div>
              </div>

              {/* Fullscreen Map Canvas with Prominent Floating Minimize Button */}
              <div className="flex-1 h-full relative">
                {sdkStatus === 'ready' ? (
                  <div className="w-full h-full" ref={fullscreenMapContainerRef} />
                ) : (
                  <iframe
                    title="Google Maps Fullscreen Clinic Preview"
                    src={embedMapUrl}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                )}

                {/* Floating Top-Right Minimize Map Control directly on the Map Canvas */}
                <div className="absolute top-4 right-4 z-30 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(false)}
                    className="px-4 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xl shadow-purple-950/60 border border-purple-400/50 cursor-pointer transition active:scale-95"
                    title={trText('Minimize Map (Esc)', '지도 화면 축소 (Esc)')}
                  >
                    <Minimize2 className="w-4 h-4" />
                    <span>{trText('Minimize Map', '화면 축소')}</span>
                  </button>
                </div>

                {sdkStatus === 'ready' && pannedCenter && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30">
                    <button
                      type="button"
                      onClick={handleSearchPannedArea}
                      className="px-4 py-2 rounded-full bg-slate-900/95 hover:bg-purple-600 text-white text-xs font-black shadow-2xl border border-white/20 flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5 text-purple-300" />
                      <span>{trText('Search this area', '이 지도 영역에서 재검색')}</span>
                    </button>
                  </div>
                )}

                {sdkStatus === 'ready' && (
                  <div className="absolute bottom-6 right-6 z-30 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleRecenter}
                      className="w-11 h-11 rounded-2xl bg-[#0b0c14]/90 backdrop-blur-md border border-zinc-800 text-white flex items-center justify-center shadow-2xl hover:bg-zinc-800 transition cursor-pointer"
                      title={trText('Recenter', '기준 위치로 이동')}
                    >
                      <LocateFixed className="w-5 h-5 text-purple-400" />
                    </button>
                    <div className="bg-[#0b0c14]/90 backdrop-blur-md border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                      <button
                        type="button"
                        onClick={handleZoomIn}
                        className="w-11 h-10 text-white hover:bg-zinc-800 flex items-center justify-center transition border-b border-zinc-800 cursor-pointer"
                        title={trText('Zoom In', '확대')}
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleZoomOut}
                        className="w-11 h-10 text-white hover:bg-zinc-800 flex items-center justify-center transition cursor-pointer"
                        title={trText('Zoom Out', '축소')}
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal: Referral confirmation message (Portaled to document.body so visible in both inline and fullscreen map modes) */}
      {referralMessage &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setReferralMessage(null);
            }}
            className="fixed inset-0 z-120 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in overflow-y-auto"
          >
            <div
              ref={referralModalRef}
              className="bg-[#0c0d16] rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border border-zinc-800 text-center space-y-4 my-auto animate-scale-up"
            >
              <div className="w-14 h-14 bg-purple-950/80 text-purple-300 border border-purple-800/60 rounded-full flex items-center justify-center mx-auto">
                <Calendar className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-black text-white">
                  {trText('Referral Request Submitted', '상담 및 예약 의뢰 완료')}
                </h4>
                <p className="text-xs sm:text-sm text-zinc-400 font-medium leading-relaxed">
                  {referralMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReferralMessage(null)}
                className="w-full py-2.5 bg-linear-to-r from-purple-700 to-indigo-600 text-white text-xs sm:text-sm font-black rounded-xl cursor-pointer shadow-lg shadow-purple-950/60 border border-purple-400/30 hover:brightness-110 transition"
              >
                {t.buttons.confirm}
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Modal: Global Directions & Clinic Details (Portaled to document.body so visible in both inline and fullscreen map modes) */}
      {activeDirectionsClinic &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setDirectionsClinic(null);
            }}
            className="fixed inset-0 z-120 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in overflow-y-auto"
          >
            <div
              ref={directionsModalRef}
              className="bg-[#0c0d16] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-zinc-800 space-y-4 my-auto max-h-[90vh] overflow-y-auto animate-scale-up"
            >
              <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
                <div className="flex items-center gap-2 min-w-0">
                  <Navigation className="w-5 h-5 text-purple-400 shrink-0" />
                  <h3 className="text-base font-black text-white truncate">
                    {clinicName(activeDirectionsClinic)} — {t.labels.directionsTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectionsClinic(null)}
                  className="text-zinc-400 hover:text-white p-1 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-zinc-300 font-medium leading-relaxed">
                {t.labels.addressLabel}: {activeDirectionsClinic.address} (
                {formatDistanceLabel(activeDirectionsClinic.distanceKm)}{' '}
                {trText('from live location', '내 실시간 위치 기준')})
              </p>

              {routeSummary && (
                <div className="px-3.5 py-2.5 bg-purple-950/50 border border-purple-700/50 rounded-xl flex items-center justify-between text-xs text-purple-200">
                  <span className="font-bold">
                    {trText('Estimated Driving Route', '예상 이동 경로 (차량 기준)')}
                  </span>
                  <span className="font-black text-white">
                    {routeSummary.duration} • {routeSummary.distance}
                  </span>
                </div>
              )}

              <div className="p-3 bg-zinc-900/60 rounded-xl border border-zinc-800 text-xs text-zinc-300 space-y-1.5">
                {activeDirectionsClinic.phone && (
                  <p className="font-bold text-white flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-purple-400" />
                    <span>
                      {trText('Tel:', '대표 전화:')} {activeDirectionsClinic.phone}
                    </span>
                  </p>
                )}
                <p className="text-[11px] text-zinc-400">
                  {clinicHours(activeDirectionsClinic.openingHours)}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <a
                  href={buildGoogleDirectionsUrl(activeDirectionsClinic)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs sm:text-sm font-black text-center shadow-lg cursor-pointer transition flex items-center justify-center gap-2"
                >
                  <Navigation className="w-4 h-4" />
                  <span>
                    {trText(
                      'Start Google Maps Turn-by-Turn Directions',
                      'Google 지도 실시간 길찾기 시작'
                    )}
                  </span>
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={buildGooglePlaceUrl(activeDirectionsClinic)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold text-center cursor-pointer transition flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-purple-400" />
                    <span>{trText('View on Google Maps', 'Google 지도 상세')}</span>
                  </a>

                  {activeDirectionsClinic.websiteUrl ? (
                    <a
                      href={activeDirectionsClinic.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold text-center cursor-pointer transition flex items-center justify-center gap-1.5"
                    >
                      <Globe className="w-3.5 h-3.5 text-purple-400" />
                      <span>{trText('Official Website', '공식 웹사이트')}</span>
                    </a>
                  ) : (
                    <a
                      href={`https://maps.apple.com/?daddr=${activeDirectionsClinic.lat},${activeDirectionsClinic.lng}&q=${encodeURIComponent(
                        clinicName(activeDirectionsClinic)
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold text-center cursor-pointer transition flex items-center justify-center gap-1.5"
                    >
                      <MapPin className="w-3.5 h-3.5 text-purple-400" />
                      <span>Apple Maps</span>
                    </a>
                  )}
                </div>

                {isWithinSouthKorea(activeDirectionsClinic.lat, activeDirectionsClinic.lng) && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://map.naver.com/v5/search/${encodeURIComponent(
                        activeDirectionsClinic.name
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2 rounded-xl bg-[#03C75A] hover:bg-[#02b350] text-white text-xs font-black text-center shadow-md cursor-pointer transition"
                    >
                      Naver Map
                    </a>
                    <a
                      href={`https://map.kakao.com/link/to/${encodeURIComponent(
                        activeDirectionsClinic.name
                      )},${activeDirectionsClinic.lat},${activeDirectionsClinic.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2 rounded-xl bg-[#FEE500] hover:bg-[#ebd300] text-slate-900 text-xs font-black text-center shadow-md cursor-pointer transition"
                    >
                      Kakao Map
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Navigation Footer Buttons */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-2 px-6 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs sm:text-sm rounded-2xl border border-zinc-800 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.buttons.prev}</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-linear-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-xl shadow-purple-950/60 border border-purple-400/30 transition cursor-pointer"
        >
          <span>{t.buttons.next}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
