// Cities and truck types the backend understands. Keep in sync with backend/app/core/constants.py.
export const CITIES = [
  { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
  { name: 'Tiruppur', lat: 11.1085, lng: 77.3411 },
  { name: 'Salem', lat: 11.6643, lng: 78.146 },
  { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
  { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
  { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
  { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
  { name: 'Trichy', lat: 10.7905, lng: 78.7047 },
] as const;

export const CITY_NAMES: string[] = CITIES.map((c) => c.name);

export const cityGeo = (name: string): { lat: number; lng: number } => {
  const c = CITIES.find((x) => x.name === name);
  return c ? { lat: c.lat, lng: c.lng } : { lat: 11.0168, lng: 76.9558 };
};

/** Straight-line distance between two cities in km (not road distance). */
export const cityDistanceKm = (from: string, to: string): number => {
  const a = cityGeo(from);
  const b = cityGeo(to);
  const r = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

export const TRUCK_TYPES = [
  { name: 'Mini Truck', maxWeightKg: 1500, maxVolumeM3: 9 },
  { name: 'LCV', maxWeightKg: 3500, maxVolumeM3: 18 },
  { name: 'Medium Truck', maxWeightKg: 9000, maxVolumeM3: 35 },
  { name: 'Heavy Truck', maxWeightKg: 16000, maxVolumeM3: 55 },
  { name: 'Reefer Truck', maxWeightKg: 6000, maxVolumeM3: 24 },
] as const;
