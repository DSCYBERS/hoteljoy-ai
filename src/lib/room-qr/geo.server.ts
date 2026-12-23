const EARTH_RADIUS_METERS = 6_371_000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0, Math.round(EARTH_RADIUS_METERS * c));
}

export function estimateTravelTimes(distanceMeters: number): {
  walkMinutes: number | null;
  driveMinutes: number;
} {
  // Typical urban walking ~75 m/min (4.5 km/h); show walking time up to 5 km.
  const walkMinutes = distanceMeters <= 5000 ? Math.max(1, Math.round(distanceMeters / 75)) : null;
  // Typical city driving ~450 m/min (27 km/h) plus 2 min buffer.
  const driveMinutes = Math.max(2, Math.round(distanceMeters / 450) + 2);
  return { walkMinutes, driveMinutes };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  if (meters >= 10_000) return `${Math.round(meters / 1000)} km`;
  return `${(Math.round(meters / 100) / 10).toFixed(1)} km`;
}

export function buildDirectionsUrl(params: {
  originLat?: number | null;
  originLng?: number | null;
  destLat: number;
  destLng: number;
  destName?: string;
}): string {
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  if (
    typeof params.originLat === "number" &&
    typeof params.originLng === "number" &&
    Number.isFinite(params.originLat) &&
    Number.isFinite(params.originLng)
  ) {
    url.searchParams.set("origin", `${params.originLat},${params.originLng}`);
  }
  url.searchParams.set("destination", `${params.destLat},${params.destLng}`);
  if (params.destName) {
    url.searchParams.set("destination_place_id", "");
  }
  url.searchParams.delete("destination_place_id");
  return url.toString();
}

export async function computeVerifiedDistance(
  origin: { lat?: number | null; lng?: number | null },
  dest: { lat: number; lng: number },
): Promise<{
  distanceMeters: number;
  walkMinutes: number | null;
  driveMinutes: number;
  source: "GOOGLE_DISTANCE_MATRIX" | "HAVERSINE";
}> {
  const hasOrigin =
    typeof origin.lat === "number" &&
    typeof origin.lng === "number" &&
    Number.isFinite(origin.lat) &&
    Number.isFinite(origin.lng);

  const googleKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (hasOrigin && googleKey) {
    try {
      const originStr = `${origin.lat},${origin.lng}`;
      const destStr = `${dest.lat},${dest.lng}`;
      const [driveRes, walkRes] = await Promise.all([
        fetch(
          `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(originStr)}&destinations=${encodeURIComponent(destStr)}&mode=driving&key=${encodeURIComponent(googleKey)}`,
          { signal: AbortSignal.timeout(6000) },
        ),
        fetch(
          `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${encodeURIComponent(originStr)}&destinations=${encodeURIComponent(destStr)}&mode=walking&key=${encodeURIComponent(googleKey)}`,
          { signal: AbortSignal.timeout(6000) },
        ),
      ]);
      if (driveRes.ok) {
        const driveJson = (await driveRes.json()) as any;
        const elem = driveJson?.rows?.[0]?.elements?.[0];
        if (elem?.status === "OK" && typeof elem.distance?.value === "number") {
          const distanceMeters = Math.round(elem.distance.value);
          const driveMinutes = Math.max(1, Math.round((elem.duration?.value ?? 120) / 60));
          let walkMinutes: number | null = distanceMeters <= 5000 ? Math.max(1, Math.round(distanceMeters / 75)) : null;
          if (walkRes.ok) {
            const walkJson = (await walkRes.json()) as any;
            const walkElem = walkJson?.rows?.[0]?.elements?.[0];
            if (walkElem?.status === "OK" && typeof walkElem.duration?.value === "number" && distanceMeters <= 5000) {
              walkMinutes = Math.max(1, Math.round(walkElem.duration.value / 60));
            }
          }
          return { distanceMeters, walkMinutes, driveMinutes, source: "GOOGLE_DISTANCE_MATRIX" };
        }
      }
    } catch {
      // Fallback cleanly to exact Haversine calculation.
    }
  }

  const distanceMeters = hasOrigin
    ? haversineMeters(origin.lat!, origin.lng!, dest.lat, dest.lng)
    : 0;
  const times = estimateTravelTimes(distanceMeters);
  return {
    distanceMeters,
    walkMinutes: times.walkMinutes,
    driveMinutes: times.driveMinutes,
    source: "HAVERSINE",
  };
}
