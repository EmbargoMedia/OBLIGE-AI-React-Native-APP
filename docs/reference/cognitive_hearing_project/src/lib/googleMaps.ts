import { CareClinic, Language } from '../types';
import { translateText, translateAddress } from './autoTranslate';

declare const __GOOGLE_MAPS_API_KEY__: string | undefined;

export interface GlobalCoordinates {
  lat: number;
  lng: number;
}

export interface ResolvedLocation extends GlobalCoordinates {
  source: 'gps' | 'ip' | 'search' | 'timezone';
  label?: string;
  errorMessage?: string;
  /** Reported accuracy radius in meters (browser geolocation or Google Geolocation API). */
  accuracyMeters?: number;
}

export interface RouteDistanceMetric {
  distanceKm: number;
  durationText?: string;
  isRoadRoute: boolean;
}

export interface LocationSearchResult extends GlobalCoordinates {
  displayName: string;
  formattedAddress: string;
}

// -----------------------------------------------------------------------------
// Minimal, strict TypeScript declarations for Google Maps JS v3 (dynamic load)
// -----------------------------------------------------------------------------
export interface GoogleLatLng {
  lat(): number;
  lng(): number;
}

export interface GoogleMapStyle {
  featureType?: string;
  elementType?: string;
  stylers: Array<Record<string, string | number | boolean>>;
}

export interface GoogleMapOptions {
  center: GlobalCoordinates;
  zoom: number;
  styles?: GoogleMapStyle[];
  disableDefaultUI?: boolean;
  zoomControl?: boolean;
  mapTypeControl?: boolean;
  streetViewControl?: boolean;
  fullscreenControl?: boolean;
  clickableIcons?: boolean;
  gestureHandling?: 'greedy' | 'cooperative' | 'none' | 'auto';
  backgroundColor?: string;
  internalUsageAttributionIds?: string[];
}

export interface GoogleMapsEventListener {
  remove(): void;
}

export interface GoogleMapMouseEvent {
  placeId?: string;
  stop?: () => void;
}

export interface GoogleLatLngBounds {
  extend(point: GlobalCoordinates | GoogleLatLng): void;
}

export interface GoogleCircleOptions {
  map?: GoogleMapInstance | null;
  center: GlobalCoordinates;
  radius: number;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  fillColor?: string;
  fillOpacity?: number;
  clickable?: boolean;
  zIndex?: number;
}

export interface GoogleCircleInstance {
  setMap(map: GoogleMapInstance | null): void;
  setCenter(center: GlobalCoordinates): void;
  setRadius(radiusMeters: number): void;
  setVisible?(visible: boolean): void;
}

export interface GoogleMapInstance {
  setCenter(latlng: GlobalCoordinates | GoogleLatLng): void;
  panTo(latlng: GlobalCoordinates | GoogleLatLng): void;
  setZoom(zoom: number): void;
  getZoom(): number | undefined;
  getCenter(): GoogleLatLng | undefined;
  setOptions(options: Partial<GoogleMapOptions>): void;
  fitBounds(bounds: GoogleLatLngBounds, padding?: number | Record<string, number>): void;
  addListener(
    eventName: string,
    handler: (event?: GoogleMapMouseEvent) => void
  ): GoogleMapsEventListener;
}

export interface GoogleOverlayProjection {
  fromLatLngToDivPixel(latLng: GoogleLatLng | GlobalCoordinates): { x: number; y: number } | null;
}

export interface GoogleOverlayPanes {
  overlayMouseTarget: HTMLElement;
   floatPane?: HTMLElement;
}

export interface GoogleOverlayViewInstance {
  setMap(map: GoogleMapInstance | null): void;
  getProjection(): GoogleOverlayProjection | undefined;
  getPanes(): GoogleOverlayPanes | null;
  onAdd?(): void;
  draw?(): void;
  onRemove?(): void;
}

export interface GooglePolylineOptions {
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  zIndex?: number;
}

export interface GooglePolylineInstance {
  setMap(map: GoogleMapInstance | null): void;
  setOptions?(options: GooglePolylineOptions): void;
}

interface GoogleRouteInstance {
  distanceMeters?: number | null;
  durationMillis?: number | null;
  createPolylines?(options?: GooglePolylineOptions): GooglePolylineInstance[];
}

interface GoogleRouteMatrixItem {
  originIndex?: number;
  destinationIndex?: number;
  distanceMeters?: number | null;
  durationMillis?: number | null;
  condition?: string;
  error?: unknown;
}

interface GoogleRouteMatrixRow {
  items: GoogleRouteMatrixItem[];
}

interface GoogleRoutesLibrary {
  Route?: {
    computeRoutes?(request: {
      origin: GlobalCoordinates | { waypoint: GlobalCoordinates };
      destination: GlobalCoordinates | { waypoint: GlobalCoordinates };
      travelMode?: string;
      fields: string[];
    }): Promise<{ routes?: GoogleRouteInstance[] }>;
  };
  RouteMatrix?: {
    computeRouteMatrix?(request: {
      origins: Array<GlobalCoordinates | { waypoint: GlobalCoordinates }>;
      destinations: Array<GlobalCoordinates | { waypoint: GlobalCoordinates }>;
      travelMode?: string;
      fields: string[];
    }): Promise<{ rows?: GoogleRouteMatrixRow[] }>;
  };
}

interface GooglePlaceNewInstance {
  id: string;
  displayName?: string | { text?: string };
  formattedAddress?: string;
  location?: GoogleLatLng | GlobalCoordinates;
  rating?: number;
  userRatingCount?: number;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  regularOpeningHours?: {
    weekdayDescriptions?: string[];
    openNow?: boolean;
  };
  isOpen?: () => Promise<boolean | undefined>;
  types?: string[];
  primaryType?: string;
  primaryTypeDisplayName?: string | { text?: string };
  businessStatus?: string;
  googleMapsURI?: string;
  websiteURI?: string;
  fetchFields?(options: { fields: string[] }): Promise<{ place: GooglePlaceNewInstance }>;
}

interface GoogleGeocoderAddressComponent {
  long_name: string;
  short_name: string;
  types: string[];
}

interface GoogleGeocoderResult {
  formatted_address: string;
  address_components: GoogleGeocoderAddressComponent[];
  geometry: {
    location: GoogleLatLng;
  };
}

export interface GoogleMapsNamespace {
  Map: new (mapDiv: HTMLElement, opts?: GoogleMapOptions) => GoogleMapInstance;
  LatLng: new (lat: number, lng: number) => GoogleLatLng;
  LatLngBounds: new () => GoogleLatLngBounds;
  Circle: new (opts?: GoogleCircleOptions) => GoogleCircleInstance;
  OverlayView: new () => GoogleOverlayViewInstance;
  Geocoder: new () => {
    geocode(
      request: { location?: GlobalCoordinates; address?: string; language?: string },
      callback?: (results: GoogleGeocoderResult[] | null, status: string) => void
    ): Promise<{ results: GoogleGeocoderResult[] }>;
  };
  TravelMode?: {
    DRIVING: string;
    WALKING: string;
    TRANSIT: string;
  };
  event: {
    trigger(instance: unknown, eventName: string): void;
  };
  places?: {
    Place?: {
      new (opts: { id: string; requestedLanguage?: string }): GooglePlaceNewInstance;
      searchByText?(request: {
        textQuery: string;
        fields: string[];
        locationBias?: { center: GlobalCoordinates; radius: number };
        rankPreference?: 'DISTANCE' | 'RELEVANCE';
        maxResultCount?: number;
        language?: string;
        languageCode?: string;
      }): Promise<{ places: GooglePlaceNewInstance[] }>;
    };
    PlacesService?: new (attrContainer: HTMLDivElement | HTMLElement) => {
      textSearch(
        request: {
          query: string;
          location?: GlobalCoordinates;
          radius?: number;
          language?: string;
        },
        callback: (
          results: Array<{
            place_id?: string;
            name?: string;
            formatted_address?: string;
            vicinity?: string;
            geometry?: { location?: { lat(): number; lng(): number } };
            rating?: number;
            user_ratings_total?: number;
            formatted_phone_number?: string;
            international_phone_number?: string;
            types?: string[];
            business_status?: string;
            opening_hours?: { open_now?: boolean };
          }> | null,
          status: string
        ) => void
      ): void;
    };
  };
  importLibrary?: (libraryName: string) => Promise<unknown>;
}

interface GoogleWindow extends Window {
  google?: {
    maps?: GoogleMapsNamespace;
  };
  gm_authFailure?: () => void;
  __obligeGoogleMapsReady?: () => void;
}

// -----------------------------------------------------------------------------
// Clean Light & Dark Google Map Styles
// -----------------------------------------------------------------------------
export const GOOGLE_MAP_LIGHT_STYLES: GoogleMapStyle[] = [
  {
    featureType: 'poi.business',
    stylers: [{ visibility: 'simplified' }],
  },
  {
    featureType: 'transit',
    elementType: 'labels.icon',
    stylers: [{ saturation: -25 }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#dbeafe' }],
  },
  {
    featureType: 'landscape.man_made',
    elementType: 'geometry.fill',
    stylers: [{ color: '#f8fafc' }],
  },
];

export const GOOGLE_MAP_DARK_STYLES: GoogleMapStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#e2e8f0' }],
  },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }],
  },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ color: '#0f2922' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#1e293b' }],
  },
  {
    featureType: 'road',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#334155' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#312e81' }],
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#1e293b' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#020617' }],
  },
  {
    featureType: 'water',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#475569' }],
  },
];

// -----------------------------------------------------------------------------
// Exact WGS-84 Ellipsoid Distance & Formatting Utilities
// -----------------------------------------------------------------------------
/**
 * Computes exact WGS-84 geodesic distance (Vincenty inverse formula) in kilometers
 * with 1-meter precision, matching Google Maps geodesic distance measurements globally.
 */
export function computeExactDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if (lat1 === lat2 && lng1 === lng2) return 0;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const a = 6378137.0; // WGS-84 semi-major axis (meters)
  const f = 1 / 298.257223563; // WGS-84 flattening
  const b = (1 - f) * a;

  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const L = toRad(lng2 - lng1);

  const U1 = Math.atan((1 - f) * Math.tan(phi1));
  const U2 = Math.atan((1 - f) * Math.tan(phi2));
  const sinU1 = Math.sin(U1);
  const cosU1 = Math.cos(U1);
  const sinU2 = Math.sin(U2);
  const cosU2 = Math.cos(U2);

  let lambda = L;
  let prevLambda = 0;
  let iterLimit = 100;
  let cosSqAlpha = 0;
  let sinSigma = 0;
  let cos2SigmaM = 0;
  let cosSigma = 0;
  let sigma = 0;

  do {
    const sinLambda = Math.sin(lambda);
    const cosLambda = Math.cos(lambda);
    const t1 = cosU2 * sinLambda;
    const t2 = cosU1 * sinU2 - sinU1 * cosU2 * cosLambda;
    sinSigma = Math.sqrt(t1 * t1 + t2 * t2);
    if (sinSigma === 0) return 0; // Co-incident points

    cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosLambda;
    sigma = Math.atan2(sinSigma, cosSigma);
    const sinAlpha = (cosU1 * cosU2 * sinLambda) / sinSigma;
    cosSqAlpha = 1 - sinAlpha * sinAlpha;
    cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - (2 * sinU1 * sinU2) / cosSqAlpha : 0;

    const C = (f / 16) * cosSqAlpha * (4 + f * (4 - 3 * cosSqAlpha));
    prevLambda = lambda;
    lambda =
      L +
      (1 - C) *
        f *
        sinAlpha *
        (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
  } while (Math.abs(lambda - prevLambda) > 1e-12 && --iterLimit > 0);

  if (iterLimit === 0) {
    // Fallback for nearly antipodal points using IUGG mean radius
    const R = 6371.0088;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return Math.round(R * c * 1000) / 1000;
  }

  const uSq = (cosSqAlpha * (a * a - b * b)) / (b * b);
  const A = 1 + (uSq / 16384) * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
  const B = (uSq / 1024) * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
  const deltaSigma =
    B *
    sinSigma *
    (cos2SigmaM +
      (B / 4) *
        (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
          (B / 6) *
            cos2SigmaM *
            (-3 + 4 * sinSigma * sinSigma) *
            (-3 + 4 * cos2SigmaM * cos2SigmaM)));

  const meters = b * A * (sigma - deltaSigma);
  return Math.round(meters) / 1000;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  return computeExactDistanceKm(lat1, lng1, lat2, lng2);
}

export function formatDistanceLabel(distanceKm: number): string {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return '--';
  }
  if (distanceKm < 1) {
    return `${Math.max(1, Math.round(distanceKm * 1000))} m`;
  }
  const roundedTenths = Math.round(distanceKm * 10) / 10;
  const formatted = roundedTenths.toLocaleString('en-US', {
    minimumFractionDigits: roundedTenths % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  });
  return `${formatted} km`;
}

export function formatDurationMillis(durationMillis: number, language: Language): string {
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60000));
  const isKo = language === 'ko';
  if (totalMinutes < 60) {
    return isKo ? `${totalMinutes}분` : `${totalMinutes} min`;
  }
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (mins === 0) {
    return isKo ? `${hrs}시간` : `${hrs} hr`;
  }
  return isKo ? `${hrs}시간 ${mins}분` : `${hrs} hr ${mins} min`;
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractPlaceText(val: string | { text?: string } | undefined | null): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && typeof val.text === 'string') return val.text;
  return '';
}

// -----------------------------------------------------------------------------
// Environment-Only API Key Resolution (No Frontend Key Storage)
// -----------------------------------------------------------------------------
function isPlaceholderKey(val: string | undefined | null): boolean {
  if (!val) return true;
  const trimmed = val.trim();
  if (!trimmed) return true;
  const upper = trimmed.toUpperCase();
  return (
    upper === 'YOUR_GOOGLE_MAPS_API_KEY' ||
    upper === 'MY_GOOGLE_MAPS_API_KEY' ||
    upper === 'REPLACE_WITH_YOUR_KEY'
  );
}

export function getGoogleMapsApiKey(): string {
  try {
    // Ensure any legacy runtime key is purged from browser localStorage
    localStorage.removeItem('ch_google_maps_api_key');
  } catch {
    // ignore storage access issues
  }

  const viteKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  if (viteKey && !isPlaceholderKey(viteKey)) {
    return viteKey;
  }

  const definedKey =
    typeof __GOOGLE_MAPS_API_KEY__ !== 'undefined' ? __GOOGLE_MAPS_API_KEY__?.trim() : '';
  if (definedKey && !isPlaceholderKey(definedKey)) {
    return definedKey;
  }

  return '';
}

// -----------------------------------------------------------------------------
// Dynamic Google Maps JavaScript SDK Loader
// -----------------------------------------------------------------------------
let activeSdkPromise: Promise<GoogleMapsNamespace> | null = null;
let loadedKey: string | null = null;
let authFailedKey: string | null = null;

function mapLanguageCode(language: Language): string {
  switch (language) {
    case 'ko':
      return 'ko';
    case 'ja':
      return 'ja';
    case 'zh':
      return 'zh-CN';
    case 'th':
      return 'th';
    case 'hi':
      return 'hi';
    case 'it':
      return 'it';
    case 'fr':
      return 'fr';
    case 'en':
    default:
      return 'en';
  }
}

export async function loadGoogleMapsSdk(
  apiKey: string,
  language: Language
): Promise<GoogleMapsNamespace> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('MISSING_API_KEY');
  }
  if (authFailedKey === trimmedKey) {
    throw new Error('GOOGLE_MAPS_AUTH_FAILURE');
  }

  const win = window as GoogleWindow;

  // If a different key was previously loaded or failed, reset existing script & state
  if (loadedKey && loadedKey !== trimmedKey) {
    const existingScript = document.querySelector('script[data-oblige-gmaps="true"]');
    if (existingScript) {
      existingScript.remove();
    }
    delete win.google;
    activeSdkPromise = null;
    loadedKey = null;
  }

  if (win.google?.maps?.Map && loadedKey === trimmedKey) {
    return win.google.maps;
  }

  if (activeSdkPromise && loadedKey === trimmedKey) {
    return activeSdkPromise;
  }

  loadedKey = trimmedKey;

  activeSdkPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    win.gm_authFailure = () => {
      authFailedKey = trimmedKey;
      activeSdkPromise = null;
      window.dispatchEvent(new CustomEvent('oblige-gmaps-auth-failure'));
      reject(new Error('GOOGLE_MAPS_AUTH_FAILURE'));
    };

    const finalizeLoad = async () => {
      try {
        const maps = win.google?.maps;
        if (!maps) {
          throw new Error('Google Maps namespace unavailable');
        }
        if (typeof maps.importLibrary === 'function') {
          await Promise.all([
            maps.importLibrary('maps'),
            maps.importLibrary('places').catch(() => undefined),
            maps.importLibrary('geocoding').catch(() => undefined),
            maps.importLibrary('routes').catch(() => undefined),
          ]);
        }
        if (!maps.Map) {
          throw new Error('Google Maps constructor unavailable');
        }
        resolve(maps);
      } catch (err) {
        activeSdkPromise = null;
        reject(err);
      }
    };

    if (win.google?.maps) {
      void finalizeLoad();
      return;
    }

    const existing = document.querySelector('script[data-oblige-gmaps="true"]') as HTMLScriptElement | null;
    if (existing) {
      existing.remove();
    }

    win.__obligeGoogleMapsReady = () => {
      void finalizeLoad();
    };

    const script = document.createElement('script');
    script.dataset.obligeGmaps = 'true';
    script.async = true;
    script.defer = true;
    const hl = mapLanguageCode(language);
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      trimmedKey
    )}&v=weekly&libraries=places,geocoding,routes&loading=async&language=${encodeURIComponent(
      hl
    )}&callback=__obligeGoogleMapsReady`;

    script.onerror = () => {
      activeSdkPromise = null;
      loadedKey = null;
      reject(new Error('GOOGLE_MAPS_SCRIPT_LOAD_ERROR'));
    };

    document.head.appendChild(script);
  });

  return activeSdkPromise;
}

// -----------------------------------------------------------------------------
// Custom HTML Marker Overlay (No Map ID Required, Supports Light & Dark Styles)
// -----------------------------------------------------------------------------
export function createHtmlMapPin(
  maps: GoogleMapsNamespace,
  map: GoogleMapInstance,
  options: {
    position: GlobalCoordinates;
    html: string;
    anchor: 'bottom' | 'center';
    zIndex?: number;
    onClick?: () => void;
  }
): GoogleOverlayViewInstance {
  const OverlayBase = maps.OverlayView;

  class HtmlPinOverlay extends OverlayBase {
    private containerDiv: HTMLDivElement | null = null;
    private listeners: Array<{ remove: () => void }> = [];

    override onAdd(): void {
      const div = document.createElement('div');
      div.style.position = 'absolute';
      div.style.transform =
        options.anchor === 'bottom' ? 'translate(-50%, -100%)' : 'translate(-50%, -50%)';
      div.style.zIndex = String(options.zIndex ?? 100);
      div.style.cursor = options.onClick ? 'pointer' : 'default';
      div.style.pointerEvents = options.onClick ? 'auto' : 'none';
      div.style.willChange = 'transform, left, top';
      div.innerHTML = options.html;

      if (options.onClick) {
        (
          OverlayBase as unknown as {
            preventMapHitsAndGesturesFrom?: (el: HTMLElement) => void;
          }
        ).preventMapHitsAndGesturesFrom?.(div);

        div.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
        });
        div.addEventListener('mousedown', (e) => {
          e.stopPropagation();
        });
        div.addEventListener('click', (e) => {
          e.stopPropagation();
          options.onClick?.();
        });
        div.addEventListener('mouseenter', () => {
          div.style.zIndex = '9999';
        });
        div.addEventListener('mouseleave', () => {
          div.style.zIndex = String(options.zIndex ?? 100);
        });
      }

      this.containerDiv = div;
      const panes = this.getPanes();
      // Mount to floatPane (Pane 6, topmost pane) so markers remain 100% visible and unclipped during zoom
      const targetPane = panes?.floatPane || panes?.overlayMouseTarget;
      targetPane?.appendChild(div);

      // Listen for map zoom and bounds events to guarantee pins never disappear or lag during zoom
      try {
        const zoomListener = map.addListener('zoom_changed', () => {
          this.draw();
        });
        const boundsListener = map.addListener('bounds_changed', () => {
          this.draw();
        });
        if (zoomListener) this.listeners.push(zoomListener);
        if (boundsListener) this.listeners.push(boundsListener);
      } catch {
        // Fallback if map event listener registration fails
      }
    }

    override draw(): void {
      if (!this.containerDiv) return;
      const projection = this.getProjection();
      if (!projection) return;
      const latLng = new maps.LatLng(options.position.lat, options.position.lng);
      const point = projection.fromLatLngToDivPixel(latLng);
      if (point && !isNaN(point.x) && !isNaN(point.y)) {
        this.containerDiv.style.left = `${Math.round(point.x)}px`;
        this.containerDiv.style.top = `${Math.round(point.y)}px`;
        this.containerDiv.style.display = 'block';
        this.containerDiv.style.visibility = 'visible';
      }
    }

    override onRemove(): void {
      this.listeners.forEach((l) => {
        try {
          l.remove();
        } catch {
          // Ignore listener removal errors
        }
      });
      this.listeners = [];
      if (this.containerDiv && this.containerDiv.parentNode) {
        this.containerDiv.parentNode.removeChild(this.containerDiv);
      }
      this.containerDiv = null;
    }
  }

  const overlay = new HtmlPinOverlay();
  overlay.setMap(map);
  return overlay;
}

// -----------------------------------------------------------------------------
// Global User Geolocation & Timezone/Locale Fallback
// -----------------------------------------------------------------------------
const TIMEZONE_FALLBACK_CENTERS: Record<string, { lat: number; lng: number; label: string }> = {
  'Asia/Seoul': { lat: 37.5665, lng: 126.978, label: 'Seoul, South Korea' },
  'Asia/Tokyo': { lat: 35.6762, lng: 139.6503, label: 'Tokyo, Japan' },
  'Asia/Kolkata': { lat: 12.9716, lng: 77.5946, label: 'Bengaluru / India' },
  'Asia/Calcutta': { lat: 12.9716, lng: 77.5946, label: 'Bengaluru / India' },
  'Asia/Bangkok': { lat: 13.7563, lng: 100.5018, label: 'Bangkok, Thailand' },
  'Asia/Shanghai': { lat: 31.2304, lng: 121.4737, label: 'Shanghai, China' },
  'Asia/Hong_Kong': { lat: 22.3193, lng: 114.1694, label: 'Hong Kong' },
  'Asia/Taipei': { lat: 25.033, lng: 121.5654, label: 'Taipei, Taiwan' },
  'Asia/Singapore': { lat: 1.3521, lng: 103.8198, label: 'Singapore' },
  'Asia/Jakarta': { lat: -6.2088, lng: 106.8456, label: 'Jakarta, Indonesia' },
  'Asia/Manila': { lat: 14.5995, lng: 120.9842, label: 'Manila, Philippines' },
  'Asia/Dubai': { lat: 25.2048, lng: 55.2708, label: 'Dubai, UAE' },
  'Asia/Riyadh': { lat: 24.7136, lng: 46.6753, label: 'Riyadh, Saudi Arabia' },
  'Europe/London': { lat: 51.5072, lng: -0.1276, label: 'London, United Kingdom' },
  'Europe/Paris': { lat: 48.8566, lng: 2.3522, label: 'Paris, France' },
  'Europe/Rome': { lat: 41.9028, lng: 12.4964, label: 'Rome, Italy' },
  'Europe/Berlin': { lat: 52.52, lng: 13.405, label: 'Berlin, Germany' },
  'Europe/Madrid': { lat: 40.4168, lng: -3.7038, label: 'Madrid, Spain' },
  'Europe/Amsterdam': { lat: 52.3676, lng: 4.9041, label: 'Amsterdam, Netherlands' },
  'Europe/Zurich': { lat: 47.3769, lng: 8.5417, label: 'Zurich, Switzerland' },
  'America/New_York': { lat: 40.7128, lng: -74.006, label: 'New York, NY, USA' },
  'America/Chicago': { lat: 41.8781, lng: -87.6298, label: 'Chicago, IL, USA' },
  'America/Denver': { lat: 39.7392, lng: -104.9903, label: 'Denver, CO, USA' },
  'America/Los_Angeles': { lat: 34.0522, lng: -118.2437, label: 'Los Angeles, CA, USA' },
  'America/Toronto': { lat: 43.6532, lng: -79.3832, label: 'Toronto, Canada' },
  'America/Vancouver': { lat: 49.2827, lng: -123.1207, label: 'Vancouver, Canada' },
  'America/Mexico_City': { lat: 19.4326, lng: -99.1332, label: 'Mexico City, Mexico' },
  'America/Sao_Paulo': { lat: -23.5505, lng: -46.6333, label: 'São Paulo, Brazil' },
  'Australia/Sydney': { lat: -33.8688, lng: 151.2093, label: 'Sydney, Australia' },
  'Australia/Melbourne': { lat: -37.8136, lng: 144.9631, label: 'Melbourne, Australia' },
  'Pacific/Auckland': { lat: -36.8485, lng: 174.7633, label: 'Auckland, New Zealand' },
  'Africa/Johannesburg': { lat: -26.2041, lng: 28.0473, label: 'Johannesburg, South Africa' },
  'Africa/Cairo': { lat: 30.0444, lng: 31.2357, label: 'Cairo, Egypt' },
};

const LANGUAGE_FALLBACK_CENTERS: Record<Language, { lat: number; lng: number; label: string }> = {
  ko: { lat: 37.5665, lng: 126.978, label: 'Seoul, South Korea' },
  en: { lat: 40.7128, lng: -74.006, label: 'New York, NY, USA' },
  ja: { lat: 35.6762, lng: 139.6503, label: 'Tokyo, Japan' },
  zh: { lat: 31.2304, lng: 121.4737, label: 'Shanghai, China' },
  th: { lat: 13.7563, lng: 100.5018, label: 'Bangkok, Thailand' },
  hi: { lat: 28.6139, lng: 77.209, label: 'New Delhi, India' },
  it: { lat: 41.9028, lng: 12.4964, label: 'Rome, Italy' },
  fr: { lat: 48.8566, lng: 2.3522, label: 'Paris, France' },
};

export function getTimezoneFallbackLocation(language: Language): ResolvedLocation {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_FALLBACK_CENTERS[tz]) {
      const match = TIMEZONE_FALLBACK_CENTERS[tz];
      return { lat: match.lat, lng: match.lng, label: match.label, source: 'timezone' };
    }
    if (tz?.startsWith('America/')) {
      return { lat: 40.7128, lng: -74.006, label: 'New York, NY, USA', source: 'timezone' };
    }
    if (tz?.startsWith('Europe/')) {
      return { lat: 51.5072, lng: -0.1276, label: 'London, United Kingdom', source: 'timezone' };
    }
    if (tz?.startsWith('Australia/')) {
      return { lat: -33.8688, lng: 151.2093, label: 'Sydney, Australia', source: 'timezone' };
    }
  } catch {
    // ignore
  }
  const fallback = LANGUAGE_FALLBACK_CENTERS[language] ?? LANGUAGE_FALLBACK_CENTERS.en;
  return { lat: fallback.lat, lng: fallback.lng, label: fallback.label, source: 'timezone' };
}

export function findNearestKnownRegion(lat: number, lng: number, language: Language = 'en'): string | null {
  let closestDist = Infinity;
  let closestLabel: string | null = null;

  for (const center of Object.values(TIMEZONE_FALLBACK_CENTERS)) {
    const dist = computeExactDistanceKm(lat, lng, center.lat, center.lng);
    if (dist < closestDist) {
      closestDist = dist;
      closestLabel = center.label;
    }
  }

  // If within 100km of a major known metropolitan area, return its human-readable name
  if (closestDist <= 100 && closestLabel) {
    return closestLabel;
  }

  // If inside South Korea bounds
  if (isWithinSouthKorea(lat, lng)) {
    return language === 'ko' ? '대한민국' : 'South Korea';
  }

  return null;
}

/**
 * Google Maps Platform Geolocation API fallback (used when the browser/OS cannot produce a fix,
 * e.g. macOS CoreLocation "kCLErrorLocationUnknown"). From a browser this is network/IP based,
 * so it is approximate (typically city-level) and returns an accuracy radius in meters.
 * Requires "Geolocation API" to be enabled for VITE_GOOGLE_MAPS_API_KEY in Google Cloud Console.
 */
async function fetchGoogleGeolocationFallback(): Promise<ResolvedLocation | null> {
  if (typeof fetch === 'undefined') return null;
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://www.googleapis.com/geolocation/v1/geolocate?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ considerIp: true }),
        signal: controller.signal,
      }
    );
    if (!res.ok) {
      console.warn(
        `[Geolocation] Google Geolocation API returned HTTP ${res.status}. ` +
          'Enable "Geolocation API" for this key in Google Cloud Console.'
      );
      return null;
    }
    const data = (await res.json()) as {
      location?: { lat?: number; lng?: number };
      accuracy?: number;
    };
    const lat = data.location?.lat;
    const lng = data.location?.lng;
    if (typeof lat !== 'number' || typeof lng !== 'number') return null;
    const approx = findNearestKnownRegion(lat, lng, 'en');
    return {
      lat,
      lng,
      source: 'ip',
      accuracyMeters: typeof data.accuracy === 'number' ? data.accuracy : undefined,
      label: approx ?? undefined,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Resolve the user's live location:
 *   1. Browser Geolocation (macOS CoreLocation / Wi-Fi positioning) – precise.
 *   2. Google Maps Platform Geolocation API – approximate (network/IP based).
 *   3. Timezone region – last resort, clearly flagged as approximate in the UI.
 *
 * NOTE: "CoreLocationProvider: ... kCLErrorLocationUnknown" is logged by Chrome itself when macOS
 * cannot compute a position (Wi-Fi off, Location Services disabled for the browser, no nearby
 * Wi-Fi networks). It cannot be suppressed from page code; we simply fall through to step 2.
 */
export function resolveGlobalUserLocation(language: Language): Promise<ResolvedLocation> {
  return new Promise((resolve) => {
    let settled = false;
    const safeResolve = (loc: ResolvedLocation) => {
      if (settled) return;
      settled = true;
      resolve(loc);
    };

    const fallbackToGoogleOrTimezone = async (reason?: string) => {
      try {
        const googleResolved = await fetchGoogleGeolocationFallback();
        if (googleResolved) {
          safeResolve({ ...googleResolved, errorMessage: reason });
          return;
        }
      } catch {
        // ignore
      }
      const fb = getTimezoneFallbackLocation(language);
      safeResolve({ ...fb, errorMessage: reason });
    };

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      void fallbackToGoogleOrTimezone('Geolocation not supported by browser');
      return;
    }

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const approx = findNearestKnownRegion(pos.coords.latitude, pos.coords.longitude, language);
          safeResolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            source: 'gps',
            accuracyMeters: pos.coords.accuracy,
            label: approx ?? undefined,
          });
        },
        (err) => {
          void fallbackToGoogleOrTimezone(err.message || 'Location unavailable');
        },
        {
          enableHighAccuracy: false,
          timeout: 8000,
          // Reuse a recent successful OS fix (up to 5 min old) instead of forcing a new CoreLocation query
          maximumAge: 300000,
        }
      );
    } catch (e) {
      void fallbackToGoogleOrTimezone(String(e));
    }
  });
}

export function isWithinSouthKorea(lat: number, lng: number): boolean {
  return lat >= 33.0 && lat <= 38.7 && lng >= 124.5 && lng <= 132.0;
}

// -----------------------------------------------------------------------------
// Reverse & Forward Global Geocoding (Google Maps + Open Fallback)
// -----------------------------------------------------------------------------
export async function reverseGeocodeLabel(
  lat: number,
  lng: number,
  language: Language,
  maps?: GoogleMapsNamespace | null
): Promise<string | null> {
  const hl = mapLanguageCode(language);

  if (maps?.Geocoder) {
    try {
      const geocoder = new maps.Geocoder();
      const response = await geocoder.geocode({
        location: { lat, lng },
        language: hl,
      });
      if (response.results && response.results.length > 0) {
        const comps = response.results[0].address_components || [];
        const sublocality =
          comps.find((c) => c.types.includes('sublocality_level_1') || c.types.includes('sublocality'))?.long_name ||
          comps.find((c) => c.types.includes('neighborhood'))?.long_name;
        const locality =
          comps.find((c) => c.types.includes('locality'))?.long_name ||
          comps.find((c) => c.types.includes('administrative_area_level_2'))?.long_name;
        const admin1 =
          comps.find((c) => c.types.includes('administrative_area_level_1'))?.long_name ||
          comps.find((c) => c.types.includes('administrative_area_level_1'))?.short_name;
        const country = comps.find((c) => c.types.includes('country'))?.long_name;

        const parts = [sublocality, locality, admin1, country].filter(
          (val, idx, arr): val is string => Boolean(val && arr.indexOf(val) === idx)
        );
        if (parts.length > 0) {
          const selectedParts = parts.slice(0, 3);
          if (language !== 'en') {
            try {
              const localizedParts = await Promise.all(
                selectedParts.map((p) => translateText(p, language))
              );
              const delimiter = language === 'ja' ? '、' : language === 'zh' ? '，' : ', ';
              return localizedParts.join(delimiter);
            } catch {
              // fallback to raw joined
            }
          }
          return selectedParts.join(', ');
        }
        if (response.results[0].formatted_address) {
          const rawAddr = response.results[0].formatted_address;
          if (language !== 'en') {
            try {
              const localized = await translateAddress(rawAddr, language);
              if (localized && localized.trim()) {
                return localized;
              }
            } catch {
              // fallback to rawAddr
            }
          }
          return rawAddr;
        }
      }
    } catch {
      // Fallback below if Geocoding API is not enabled separately
    }
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat)
      )}&lon=${encodeURIComponent(String(lng))}&accept-language=${encodeURIComponent(hl)}`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        address?: Record<string, string>;
        display_name?: string;
      };
      const a = data.address;
      if (a) {
        const sub = a.suburb || a.borough || a.neighbourhood || a.quarter;
        const city = a.city || a.town || a.village || a.county || a.state_district;
        const country = a.country;
        const parts = [sub, city, country].filter(
          (val, idx, arr): val is string => Boolean(val && arr.indexOf(val) === idx)
        );
        if (parts.length > 0) return parts.join(', ');
      }
    }
  } catch {
    // ignore
  }

  // 3. Fallback: match nearest known regional metropolitan center if external geocoders fail
  const fallbackRegion = findNearestKnownRegion(lat, lng, language);
  if (fallbackRegion) {
    return fallbackRegion;
  }

  return language === 'ko'
    ? `실시간 위치 (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`
    : `Current Location (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`;
}

export async function geocodeGlobalQuery(
  query: string,
  language: Language,
  maps?: GoogleMapsNamespace | null
): Promise<LocationSearchResult | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const hl = mapLanguageCode(language);

  // 1. Google Places API (New) text search for city/region/address
  if (maps?.places?.Place?.searchByText) {
    try {
      const { places } = await maps.places.Place.searchByText({
        textQuery: trimmed,
        fields: ['displayName', 'formattedAddress', 'location'],
        maxResultCount: 1,
        language: hl,
      });
      if (places && places.length > 0 && places[0].location) {
        const loc = places[0].location;
        const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
        const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
        const placeName = extractPlaceText(places[0].displayName) || trimmed;
        return {
          lat,
          lng,
          displayName: placeName,
          formattedAddress: places[0].formattedAddress || placeName,
        };
      }
    } catch {
      // Fall through to Geocoder / PlacesService
    }
  }

  // 2. Google Geocoder
  if (maps?.Geocoder) {
    try {
      const geocoder = new maps.Geocoder();
      const response = await geocoder.geocode({ address: trimmed, language: hl });
      if (response.results && response.results.length > 0) {
        const best = response.results[0];
        return {
          lat: best.geometry.location.lat(),
          lng: best.geometry.location.lng(),
          displayName: best.formatted_address.split(',')[0] || trimmed,
          formattedAddress: best.formatted_address,
        };
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  // 3. Keyless OpenStreetMap Nominatim global geocoding fallback
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
        trimmed
      )}&accept-language=${encodeURIComponent(hl)}`
    );
    if (res.ok) {
      const items = (await res.json()) as Array<{
        lat: string;
        lon: string;
        name?: string;
        display_name: string;
      }>;
      if (items.length > 0) {
        return {
          lat: parseFloat(items[0].lat),
          lng: parseFloat(items[0].lon),
          displayName: items[0].name || items[0].display_name.split(',')[0] || trimmed,
          formattedAddress: items[0].display_name,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

// -----------------------------------------------------------------------------
// Clinic Category Classifier & Relevance Filter
// -----------------------------------------------------------------------------
const EXCLUDED_RETAIL_PATTERNS =
  /\b(best buy|apple store|walmart|target|costco electronics|jbl|bose store|sony store|guitar center|music store|car audio)\b/i;

function isRelevantMedicalOrHearingPlace(name: string, types: string[]): boolean {
  if (EXCLUDED_RETAIL_PATTERNS.test(name)) {
    return false;
  }
  const joinedTypes = types.join(' ').toLowerCase();
  if (
    joinedTypes.includes('electronics_store') &&
    !/hearing|audiol|ear|clinic|medical|보청기|청각|이비인후과|補聴器|助听器|acustic|audition/i.test(name)
  ) {
    return false;
  }
  return true;
}

export function classifyClinicCategory(
  name: string,
  types: string[],
  hintCategory: CareClinic['category']
): CareClinic['category'] {
  const haystack = `${name} ${types.join(' ')}`.toLowerCase();

  if (
    /tinnitus|이명|counsel|심리|trt|acouph[eè]ne|acufen|耳鳴|耳鸣/.test(haystack)
  ) {
    return '이명/상담';
  }

  if (
    /hearing aid|hearing center|hearing care|보청기|amplifon|audika|miracle-ear|beltone|starkey|phonak|oticon|signia|widex|resound|sonova|audioproth|apparecchi acustici|補聴器|助听器/.test(
      haystack
    )
  ) {
    return '보청기센터';
  }

  if (
    /institute|research|university|cochlear|medical center|연구소|연구센터|대학병원|상급종합|인공와우|대학|大学病院|研究所/.test(
      haystack
    )
  ) {
    return '청각연구소';
  }

  if (
    /rehab|speech|therapy|재활|언어|청능|orthophon|logoped/.test(haystack)
  ) {
    return '청각재활';
  }

  if (
    /ent\b|otolaryng|ear,? nose|orl\b|otorrino|otorino|이비인후과|耳鼻|audiolog/.test(haystack)
  ) {
    return hintCategory === '청각재활' && /audiolog/.test(haystack) ? '청각재활' : '이비인후과';
  }

  return hintCategory;
}

function buildClinicTags(
  category: CareClinic['category'],
  isOpenNow: boolean | undefined,
  primaryTypeLabel: string | undefined,
  isKo: boolean
): string[] {
  const tags: string[] = [];
  if (isOpenNow === true) {
    tags.push(isKo ? '현재 영업중' : 'Open Now');
  } else if (isOpenNow === false) {
    tags.push(isKo ? '영업종료' : 'Closed Now');
  }

  if (primaryTypeLabel) {
    tags.push(primaryTypeLabel);
  }

  switch (category) {
    case '이비인후과':
      tags.push(isKo ? '정밀청력검사' : 'Audiometry', isKo ? '이비인후과 진료' : 'ENT Specialist');
      break;
    case '보청기센터':
      tags.push(isKo ? '보청기 적합 피팅' : 'Hearing Aid Fitting', isKo ? '청력평가' : 'Hearing Care');
      break;
    case '청각연구소':
      tags.push(isKo ? '청각 정밀진단' : 'Diagnostic Audiology', isKo ? '전문 연구기관' : 'Clinical Institute');
      break;
    case '청각재활':
      tags.push(isKo ? '청능훈련 프로그램' : 'Auditory Rehab', isKo ? '청각·언어치료' : 'Speech & Hearing');
      break;
    case '이명/상담':
      tags.push(isKo ? '이명 상담' : 'Tinnitus Care', isKo ? '청각 케어 상담' : 'Hearing Counseling');
      break;
  }

  return Array.from(new Set(tags)).slice(0, 4);
}

// -----------------------------------------------------------------------------
// Google Places API Global Nearby Clinic Search (New API + Legacy API Fallback)
// -----------------------------------------------------------------------------
interface SpecialtyQuerySpec {
  queryEn: string;
  queryKo: string;
  hintCategory: CareClinic['category'];
}

const SPECIALTY_QUERIES: SpecialtyQuerySpec[] = [
  {
    queryEn: 'ENT clinic otolaryngologist ear nose throat doctor',
    queryKo: '이비인후과 난청 청력검사',
    hintCategory: '이비인후과',
  },
  {
    queryEn: 'hearing aid center hearing aid store fitting',
    queryKo: '보청기센터 보청기 클리닉',
    hintCategory: '보청기센터',
  },
  {
    queryEn: 'audiology clinic audiologist cochlear hearing institute hospital',
    queryKo: '청각연구소 대학병원 이비인후과 인공와우',
    hintCategory: '청각연구소',
  },
  {
    queryEn: 'auditory rehabilitation speech hearing therapy tinnitus clinic',
    queryKo: '청각재활센터 언어청각 이명 클리닉',
    hintCategory: '청각재활',
  },
];

async function searchViaPlacesNew(
  maps: GoogleMapsNamespace,
  lat: number,
  lng: number,
  radiusMeters: number,
  language: Language
): Promise<CareClinic[] | null> {
  const PlaceCtor = maps.places?.Place;
  if (!PlaceCtor?.searchByText) return null;

  const isKo = language === 'ko';
  const useKoreanQueries = isWithinSouthKorea(lat, lng) && isKo;
  const hl = mapLanguageCode(language);

  const richFields = [
    'id',
    'displayName',
    'formattedAddress',
    'location',
    'rating',
    'userRatingCount',
    'nationalPhoneNumber',
    'internationalPhoneNumber',
    'regularOpeningHours',
    'types',
    'primaryType',
    'primaryTypeDisplayName',
    'businessStatus',
    'googleMapsURI',
    'websiteURI',
  ];

  const basicFields = [
    'id',
    'displayName',
    'formattedAddress',
    'location',
    'rating',
    'userRatingCount',
    'types',
    'primaryType',
    'businessStatus',
    'googleMapsURI',
  ];

  const runSingleQuery = async (spec: SpecialtyQuerySpec): Promise<CareClinic[]> => {
    const textQuery = useKoreanQueries ? spec.queryKo : spec.queryEn;
    const biasRadius = Math.max(radiusMeters, 5000);
    let places: GooglePlaceNewInstance[] = [];

    try {
      const resp = await PlaceCtor.searchByText!({
        textQuery,
        fields: richFields,
        locationBias: { center: { lat, lng }, radius: biasRadius },
        maxResultCount: 20,
        language: hl,
      });
      places = resp.places || [];
    } catch {
      // Retry with basic/pro fields if enterprise fields are restricted on project
      try {
        const fallbackResp = await PlaceCtor.searchByText!({
          textQuery,
          fields: basicFields,
          locationBias: { center: { lat, lng }, radius: biasRadius },
          maxResultCount: 20,
          language: hl,
        });
        places = fallbackResp.places || [];
      } catch {
        try {
          const minimalResp = await PlaceCtor.searchByText!({
            textQuery,
            fields: ['id', 'displayName', 'formattedAddress', 'location'],
            locationBias: { center: { lat, lng }, radius: biasRadius },
            maxResultCount: 20,
          });
          places = minimalResp.places || [];
        } catch {
          places = [];
        }
      }
    }

    const mapped: CareClinic[] = [];
    for (const p of places) {
      if (p.businessStatus === 'CLOSED_PERMANENTLY') continue;
      const placeName = extractPlaceText(p.displayName);
      if (!p.location || !placeName) continue;

      const pLat = typeof p.location.lat === 'function' ? p.location.lat() : p.location.lat;
      const pLng = typeof p.location.lng === 'function' ? p.location.lng() : p.location.lng;
      const types = p.types || [];

      if (!isRelevantMedicalOrHearingPlace(placeName, types)) continue;

      const category = classifyClinicCategory(placeName, types, spec.hintCategory);
      const primaryTypeLabel = extractPlaceText(p.primaryTypeDisplayName) || undefined;
      const isOpenNow = p.regularOpeningHours?.openNow;
      const weekdayDesc = p.regularOpeningHours?.weekdayDescriptions;
      const todayIdx = (new Date().getDay() + 6) % 7; // Monday = 0 in Google Places weekdayDescriptions
      const hoursSummary =
        weekdayDesc && weekdayDesc.length > 0
          ? weekdayDesc[todayIdx] || weekdayDesc[0]
          : isOpenNow === true
          ? isKo
            ? '현재 영업 중 (Google 지도 기준)'
            : 'Open now (per Google Maps)'
          : isKo
          ? '상세 영업시간은 Google 지도 참조'
          : 'See Google Maps for opening hours';

      mapped.push({
        id: `gplace-${p.id}`,
        placeId: p.id,
        name: placeName,
        category,
        address: p.formattedAddress || '',
        distanceKm: haversineKm(lat, lng, pLat, pLng),
        rating: p.rating ? Math.round(p.rating * 10) / 10 : 4.5,
        reviewsCount: p.userRatingCount ?? 0,
        phone: p.nationalPhoneNumber || p.internationalPhoneNumber || '',
        tags: buildClinicTags(category, isOpenNow, primaryTypeLabel, isKo),
        lat: pLat,
        lng: pLng,
        openingHours: hoursSummary,
        doctorInfo:
          primaryTypeLabel ||
          (isKo ? 'Google 지도 등록 전문 청각/의료기관' : 'Verified Google Maps Healthcare Facility'),
        googleMapsUrl:
          p.googleMapsURI ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            placeName
          )}&query_place_id=${encodeURIComponent(p.id)}`,
        websiteUrl: p.websiteURI,
        isOpenNow,
        source: 'google',
      });
    }
    return mapped;
  };

  try {
    const settled = await Promise.allSettled(SPECIALTY_QUERIES.map((spec) => runSingleQuery(spec)));
    const anyFulfilled = settled.some((r) => r.status === 'fulfilled');
    if (!anyFulfilled) return null;

    const combined: CareClinic[] = [];
    for (const r of settled) {
      if (r.status === 'fulfilled') {
        combined.push(...r.value);
      }
    }
    return combined;
  } catch {
    return null;
  }
}

export async function enrichClinicPlaceDetails(
  clinic: CareClinic,
  language: Language,
  maps?: GoogleMapsNamespace | null
): Promise<CareClinic> {
  if (!clinic.placeId || !maps?.places?.Place) return clinic;
  if (clinic.phone && clinic.websiteUrl) return clinic;

  const hl = mapLanguageCode(language);

  try {
    const place = new maps.places.Place({ id: clinic.placeId, requestedLanguage: hl });
    if (place.fetchFields) {
      await place.fetchFields({
        fields: [
          'nationalPhoneNumber',
          'internationalPhoneNumber',
          'regularOpeningHours',
          'websiteURI',
          'googleMapsURI',
        ],
      });
      const weekdayDesc = place.regularOpeningHours?.weekdayDescriptions;
      const todayIdx = (new Date().getDay() + 6) % 7;
      return {
        ...clinic,
        phone: place.nationalPhoneNumber || place.internationalPhoneNumber || clinic.phone,
        openingHours:
          weekdayDesc && weekdayDesc.length > 0
            ? weekdayDesc[todayIdx] || weekdayDesc[0]
            : clinic.openingHours,
        websiteUrl: place.websiteURI || clinic.websiteUrl,
        googleMapsUrl: place.googleMapsURI || clinic.googleMapsUrl,
      };
    }
  } catch {
    // Keep existing clinic fields if detail enrichment is restricted
  }

  return clinic;
}

// -----------------------------------------------------------------------------
// Modern Google Routes API Live Distance Matrix & Polyline Route Helpers
// (Ref: https://developers.google.com/maps/documentation/javascript/routes)
// -----------------------------------------------------------------------------
let routesApiBlocked = false;

export async function computeLiveRouteDistances(params: {
  maps: GoogleMapsNamespace;
  liveOrigin: GlobalCoordinates;
  clinics: CareClinic[];
  language: Language;
}): Promise<Record<string, RouteDistanceMetric>> {
  const { maps, liveOrigin, clinics, language } = params;
  if (routesApiBlocked || typeof maps.importLibrary !== 'function' || clinics.length === 0) {
    return {};
  }

  // Only compute road routes for clinics within drivable landmass range (<= 800 km).
  // Cross-ocean / international clinics (> 800 km) retain exact WGS-84 geodesic distance.
  const routableClinics = clinics.filter(
    (c) => computeExactDistanceKm(liveOrigin.lat, liveOrigin.lng, c.lat, c.lng) <= 800
  );
  if (routableClinics.length === 0) {
    return {};
  }

  let routesLib: GoogleRoutesLibrary | null = null;
  try {
    routesLib = (await maps.importLibrary('routes')) as GoogleRoutesLibrary;
  } catch {
    routesApiBlocked = true;
    return {};
  }

  const computeFn = routesLib?.RouteMatrix?.computeRouteMatrix;
  if (!computeFn) {
    return {};
  }

  const results: Record<string, RouteDistanceMetric> = {};
  const chunkSize = 25;

  for (let i = 0; i < routableClinics.length; i += chunkSize) {
    const chunk = routableClinics.slice(i, i + chunkSize);
    const originLiteral: GlobalCoordinates = { lat: liveOrigin.lat, lng: liveOrigin.lng };
    const destLiterals: GlobalCoordinates[] = chunk.map((c) => ({ lat: c.lat, lng: c.lng }));

    let rows: GoogleRouteMatrixRow[] | undefined;
    try {
      const resp = await computeFn({
        origins: [{ waypoint: originLiteral }],
        destinations: destLiterals.map((d) => ({ waypoint: d })),
        travelMode: 'DRIVING',
        fields: ['distanceMeters', 'durationMillis', 'condition'],
      });
      rows = resp.rows;
    } catch (firstErr) {
      const msg = String(firstErr ?? '');
      if (/PERMISSION_DENIED|not enabled|ApiTargetBlocked|not activated/i.test(msg)) {
        routesApiBlocked = true;
        return results;
      }
      try {
        const altResp = await computeFn({
          origins: [originLiteral],
          destinations: destLiterals,
          travelMode: 'DRIVING',
          fields: ['distanceMeters', 'durationMillis', 'condition'],
        });
        rows = altResp.rows;
      } catch (secondErr) {
        const secondMsg = String(secondErr ?? '');
        if (/PERMISSION_DENIED|not enabled|ApiTargetBlocked|not activated/i.test(secondMsg)) {
          routesApiBlocked = true;
        }
        return results;
      }
    }

    const items = rows?.[0]?.items || [];
    items.forEach((item, idx) => {
      const targetIdx = typeof item.destinationIndex === 'number' ? item.destinationIndex : idx;
      const clinic = chunk[targetIdx];
      if (!clinic || item.error) return;
      if (item.condition && item.condition !== 'ROUTE_EXISTS') return;
      if (typeof item.distanceMeters === 'number' && item.distanceMeters > 0) {
        results[clinic.id] = {
          distanceKm: Math.round(item.distanceMeters) / 1000,
          durationText:
            typeof item.durationMillis === 'number' && item.durationMillis > 0
              ? formatDurationMillis(item.durationMillis, language)
              : undefined,
          isRoadRoute: true,
        };
      }
    });
  }

  return results;
}

export async function computeLiveDrivingRoute(params: {
  maps: GoogleMapsNamespace;
  map: GoogleMapInstance;
  origin: GlobalCoordinates;
  destination: GlobalCoordinates;
  language: Language;
}): Promise<{
  polylines: GooglePolylineInstance[];
  distanceText: string;
  durationText: string;
} | null> {
  const { maps, map, origin, destination, language } = params;
  if (routesApiBlocked || typeof maps.importLibrary !== 'function') {
    return null;
  }

  // Skip road polyline calculation across oceans / huge intercontinental distances
  if (computeExactDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng) > 1500) {
    return null;
  }

  try {
    const routesLib = (await maps.importLibrary('routes')) as GoogleRoutesLibrary;
    const computeRoutesFn = routesLib?.Route?.computeRoutes;
    if (!computeRoutesFn) return null;

    const { routes } = await computeRoutesFn({
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis'],
    });

    const primary = routes?.[0];
    if (!primary) return null;

    const polylines =
      primary.createPolylines?.({
        strokeColor: '#7e22ce',
        strokeOpacity: 0.9,
        strokeWeight: 5,
      }) ?? [];

    polylines.forEach((poly) => {
      poly.setOptions?.({
        strokeColor: '#7e22ce',
        strokeOpacity: 0.9,
        strokeWeight: 5,
      });
      poly.setMap(map);
    });

    const distanceText =
      typeof primary.distanceMeters === 'number' && primary.distanceMeters > 0
        ? formatDistanceLabel(primary.distanceMeters / 1000)
        : formatDistanceLabel(
            computeExactDistanceKm(origin.lat, origin.lng, destination.lat, destination.lng)
          );
    const durationText =
      typeof primary.durationMillis === 'number' && primary.durationMillis > 0
        ? formatDurationMillis(primary.durationMillis, language)
        : '';

    return { polylines, distanceText, durationText };
  } catch (err) {
    const msg = String(err ?? '');
    if (/PERMISSION_DENIED|not enabled|ApiTargetBlocked|not activated/i.test(msg)) {
      routesApiBlocked = true;
    }
    return null;
  }
}

// -----------------------------------------------------------------------------
// Keyless Worldwide Clinic Discovery Fallback (Used ONLY when API key is unset)
// -----------------------------------------------------------------------------
async function searchKeylessGlobalClinicsFallback(
  lat: number,
  lng: number,
  radiusKm: number,
  language: Language
): Promise<CareClinic[]> {
  const isKo = language === 'ko';
  const radiusMeters = Math.min(Math.max(Math.round(radiusKm * 1000), 100), 35000);

  const overpassQuery = `
    [out:json][timeout:12];
    (
      nwr["shop"="hearing_aids"](around:${radiusMeters},${lat},${lng});
      nwr["healthcare"="audiologist"](around:${radiusMeters},${lat},${lng});
      nwr["healthcare:speciality"~"otolaryngology|audiology",i](around:${radiusMeters},${lat},${lng});
      nwr["amenity"~"clinic|doctors|hospital"]["name"~"ENT|Ear|Hearing|Audiol|Otolaryng|ORL|이비인후과|보청기|청각|耳鼻|補聴器",i](around:${radiusMeters},${lat},${lng});
    );
    out center 30;
  `;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body: `data=${encodeURIComponent(overpassQuery)}`,
      signal: controller.signal,
    });
    if (!res.ok) return [];

    const payload = (await res.json()) as {
      elements?: Array<{
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };

    const clinics: CareClinic[] = [];
    for (const el of payload.elements || []) {
      const cLat = el.lat ?? el.center?.lat;
      const cLng = el.lon ?? el.center?.lon;
      const tags = el.tags || {};
      const name =
        (language === 'ko' && tags['name:ko']) ||
        (language === 'en' && tags['name:en']) ||
        tags.name;
      if (cLat == null || cLng == null || !name) continue;

      const typeHints = [
        tags.shop || '',
        tags.healthcare || '',
        tags['healthcare:speciality'] || '',
        tags.amenity || '',
      ];
      const hintCat: CareClinic['category'] =
        tags.shop === 'hearing_aids'
          ? '보청기센터'
          : tags.healthcare === 'audiologist'
          ? '청각재활'
          : '이비인후과';
      const category = classifyClinicCategory(name, typeHints, hintCat);

      const addrParts = [
        tags['addr:housenumber'],
        tags['addr:street'],
        tags['addr:suburb'] || tags['addr:district'],
        tags['addr:city'],
      ].filter(Boolean);

      clinics.push({
        id: `osm-${el.id}`,
        name,
        category,
        address:
          tags['addr:full'] ||
          (addrParts.length > 0
            ? addrParts.join(', ')
            : `${cLat.toFixed(4)}, ${cLng.toFixed(4)}`),
        distanceKm: haversineKm(lat, lng, cLat, cLng),
        rating: 4.5,
        reviewsCount: 0,
        phone: tags.phone || tags['contact:phone'] || '',
        tags: buildClinicTags(category, undefined, undefined, isKo),
        lat: cLat,
        lng: cLng,
        openingHours:
          tags.opening_hours ||
          (isKo ? 'Google 지도에서 상세 영업시간 확인' : 'Check Google Maps for hours'),
        doctorInfo: isKo ? '지역 청각·이비인후과 전문기관' : 'Local Hearing & ENT Care Facility',
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name} ${cLat},${cLng}`
        )}`,
        websiteUrl: tags.website || tags['contact:website'],
        source: 'osm',
      });
    }
    return clinics;
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function discoverGlobalHearingClinics(params: {
  lat: number;
  lng: number;
  radiusKm: number;
  language: Language;
  maps?: GoogleMapsNamespace | null;
  userLocation?: GlobalCoordinates | null;
}): Promise<{ clinics: CareClinic[]; provider: 'google' }> {
  const { lat, lng, radiusKm, language, maps, userLocation } = params;
  const distanceOrigin = userLocation ?? { lat, lng };
  const radiusMeters = Math.min(Math.max(Math.round(radiusKm * 1000), 100), 50000);

  if (maps?.places) {
    let rawGoogle: CareClinic[] | null = null;
    try {
      rawGoogle = await searchViaPlacesNew(maps, lat, lng, radiusMeters, language);
    } catch {
      rawGoogle = null;
    }

    if (rawGoogle && rawGoogle.length > 0) {
      // Deduplicate by placeId or normalized name+coords
      const seen = new Set<string>();
      const unique: CareClinic[] = [];
      for (const c of rawGoogle) {
        const key = c.placeId || `${c.name.toLowerCase()}-${c.lat.toFixed(4)}-${c.lng.toFixed(4)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push(c);
      }

      // Filter strictly by the selected search radius around the searched area (lat, lng),
      // while calculating each clinic's displayed distance from the user's LIVE location.
      const withinSelectedRadius = unique
        .filter((c) => computeExactDistanceKm(lat, lng, c.lat, c.lng) <= radiusKm)
        .map((c) => ({
          ...c,
          distanceKm: computeExactDistanceKm(
            distanceOrigin.lat,
            distanceOrigin.lng,
            c.lat,
            c.lng
          ),
        }));

      withinSelectedRadius.sort((a, b) => a.distanceKm - b.distanceKm);
      return { clinics: withinSelectedRadius, provider: 'google' };
    }
  }

  // Pure Google Maps Platform & Places API only: no third-party OSM or hardcoded seed fallbacks
  return { clinics: [], provider: 'google' };
}