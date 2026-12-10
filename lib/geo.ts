export interface GeoPoint {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function calculateRouteDistanceKm(points: GeoPoint[]): number {
  if (!points || points.length < 2) return 0;
  let totalM = 0;
  for (let i = 1; i < points.length; i++) {
    totalM += haversineMeters(points[i - 1], points[i]);
  }
  return Math.round((totalM / 1000) * 10) / 10;
}

/** Distancia mínima en metros desde un punto GPS al segmento más cercano de la polilínea. */
export function distancePointToRouteMeters(point: GeoPoint, route: GeoPoint[]): number {
  if (!route || route.length === 0) return Infinity;
  if (route.length === 1) return haversineMeters(point, route[0]);

  const refLatRad = toRad(point.lat);
  const mPerDegLat = 111320;
  const mPerDegLng = 111320 * Math.cos(refLatRad);

  const px = 0;
  const py = 0;
  let minDist = Infinity;

  for (let i = 0; i < route.length - 1; i++) {
    const ax = (route[i].lng - point.lng) * mPerDegLng;
    const ay = (route[i].lat - point.lat) * mPerDegLat;
    const bx = (route[i + 1].lng - point.lng) * mPerDegLng;
    const by = (route[i + 1].lat - point.lat) * mPerDegLat;

    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;

    let dist: number;
    if (abLenSq === 0) {
      dist = Math.hypot(px - ax, py - ay);
    } else {
      const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / abLenSq));
      const projX = ax + t * abx;
      const projY = ay + t * aby;
      dist = Math.hypot(px - projX, py - projY);
    }
    if (dist < minDist) minDist = dist;
  }

  return Math.round(minDist);
}

/** Parsea coordenadas desde un archivo GPX o KML en el navegador o servidor. */
export function parseGpxOrKml(xmlText: string): GeoPoint[] {
  const points: GeoPoint[] = [];

  // GPX (<trkpt lat="..." lon="..."> o <rtept lat="..." lon="...">)
  const gpxRegex = /<(?:trkpt|rtept)\b([^>]*)>/gi;
  let match: RegExpExecArray | null;
  while ((match = gpxRegex.exec(xmlText)) !== null) {
    const attrs = match[1];
    const latMatch = /lat=["']([^"']+)["']/i.exec(attrs);
    const lonMatch = /lon=["']([^"']+)["']/i.exec(attrs);
    if (latMatch && lonMatch) {
      const lat = Number(latMatch[1]);
      const lng = Number(lonMatch[1]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        points.push({ lat, lng });
      }
    }
  }
  if (points.length > 0) return points;

  // KML (<coordinates>lon,lat[,alt] ...</coordinates>)
  const kmlRegex = /<coordinates>([\s\S]*?)<\/coordinates>/gi;
  while ((match = kmlRegex.exec(xmlText)) !== null) {
    const tokens = match[1].trim().split(/\s+/);
    for (const tok of tokens) {
      const parts = tok.split(",");
      if (parts.length >= 2) {
        const lng = Number(parts[0]);
        const lat = Number(parts[1]);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          points.push({ lat, lng });
        }
      }
    }
  }
  return points;
}

export function slugifyRouteName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "ruta";
}
