/**
 * Built-in coordinates for common city names so callers can pass `city`
 * instead of raw latitude/longitude. Any location can still be searched by
 * passing latitude/longitude directly.
 */
export interface CityLocation {
  latitude: number;
  longitude: number;
}

const CITIES: Record<string, CityLocation> = {
  "new york": { latitude: 40.7128, longitude: -74.006 },
  "los angeles": { latitude: 34.0522, longitude: -118.2437 },
  chicago: { latitude: 41.8781, longitude: -87.6298 },
  houston: { latitude: 29.7604, longitude: -95.3698 },
  phoenix: { latitude: 33.4484, longitude: -112.074 },
  philadelphia: { latitude: 39.9526, longitude: -75.1652 },
  "san antonio": { latitude: 29.4241, longitude: -98.4936 },
  "san diego": { latitude: 32.7157, longitude: -117.1611 },
  dallas: { latitude: 32.7767, longitude: -96.797 },
  austin: { latitude: 30.2672, longitude: -97.7431 },
  "san jose": { latitude: 37.3382, longitude: -121.8863 },
  "san francisco": { latitude: 37.7749, longitude: -122.4194 },
  seattle: { latitude: 47.6062, longitude: -122.3321 },
  denver: { latitude: 39.7392, longitude: -104.9903 },
  boston: { latitude: 42.3601, longitude: -71.0589 },
  miami: { latitude: 25.7617, longitude: -80.1918 },
  atlanta: { latitude: 33.749, longitude: -84.388 },
  "new orleans": { latitude: 29.9511, longitude: -90.0715 },
  portland: { latitude: 45.5152, longitude: -122.6784 },
  "las vegas": { latitude: 36.1699, longitude: -115.1398 },
  detroit: { latitude: 42.3314, longitude: -83.0458 },
  minneapolis: { latitude: 44.9778, longitude: -93.265 },
  tampa: { latitude: 27.9506, longitude: -82.4572 },
  orlando: { latitude: 28.5384, longitude: -81.3789 },
  charlotte: { latitude: 35.2271, longitude: -80.8431 },
  nashville: { latitude: 36.1627, longitude: -86.7816 },
  toronto: { latitude: 43.6532, longitude: -79.3832 },
  vancouver: { latitude: 49.2827, longitude: -123.1207 },
  montreal: { latitude: 45.5019, longitude: -73.5674 },
  london: { latitude: 51.5074, longitude: -0.1278 },
  manchester: { latitude: 53.4808, longitude: -2.2426 },
  sydney: { latitude: -33.8688, longitude: 151.2093 },
  melbourne: { latitude: -37.8136, longitude: 144.9631 },
};

export function lookupCity(name: string): CityLocation | null {
  return CITIES[name.trim().toLowerCase()] ?? null;
}

export function knownCities(): string[] {
  return Object.keys(CITIES).sort();
}
