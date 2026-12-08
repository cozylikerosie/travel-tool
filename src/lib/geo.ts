export interface GeoPoint {
  lat: number;
  lng: number;
}

export function getPosition(timeout = 8000): Promise<GeoPoint | null> {
  if (!("geolocation" in navigator)) return Promise.resolve(null);
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout, maximumAge: 60000 },
    ),
  );
}

/** 座標轉地名（OpenStreetMap Nominatim，免費，每秒最多 1 次） */
export async function reverseGeocode(p: GeoPoint, lang: string): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=${p.lat}&lon=${p.lng}&accept-language=${lang}`;
    const res = await fetch(url);
    if (!res.ok) return "";
    const data = (await res.json()) as { name?: string; address?: Record<string, string> };
    const a = data.address ?? {};
    const area = a.suburb ?? a.city_district ?? a.city ?? a.town ?? a.village ?? "";
    return [data.name, area].filter(Boolean).join(", ");
  } catch {
    return "";
  }
}

export const mapsUrl = (p: GeoPoint) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
