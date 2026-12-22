export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const maps = await handleMaps(request, env, url);
    if (maps) return maps;

    // ===== เอา logic เดิมของคุณมาใส่ตรงนี้ (auth, D1, /api อื่น ๆ) =====
    // ถ้าเดิมมี if (url.pathname.startsWith("/api/")) { ... } ก็วางต่อตรงนี้ได้เลย

    return env.ASSETS.fetch(request);
  },
};

// ================= Google Maps Platform proxy =================
// key อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น (secret GOOGLE_MAPS_API_KEY)
const GEOCODE = "https://maps.googleapis.com/maps/api/geocode/json";
const PLACES  = "https://places.googleapis.com/v1";
const ROUTES  = "https://routes.googleapis.com/directions/v2:computeRoutes";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const noKey = () =>
  json({ error: "missing_key", message: "ยังไม่ได้ตั้งค่า secret GOOGLE_MAPS_API_KEY" }, 500);

// ---------- 1) Geocoding: ที่อยู่ -> พิกัด ----------
async function geocode(url, env) {
  const address = url.searchParams.get("address");
  if (!address) return json({ error: "missing_param", message: "ต้องส่ง ?address=" }, 400);

  const g = new URL(GEOCODE);
  g.searchParams.set("address", address);
  g.searchParams.set("language", "th");
  g.searchParams.set("region", "th");
  g.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);

  const res = await fetch(g, { cf: { cacheTtl: 86400, cacheEverything: true } });
  const data = await res.json();

  if (data.status !== "OK") return json({ error: data.status, message: data.error_message }, 502);

  const r = data.results[0];
  return json({
    formattedAddress: r.formatted_address,
    lat: r.geometry.location.lat,
    lng: r.geometry.location.lng,
    placeId: r.place_id,
  });
}

// ---------- 2) Nearby: ร้าน/บาร์ใกล้เคียง ----------
async function nearby(url, env) {
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    return json({ error: "missing_param", message: "ต้องส่ง ?lat= &lng=" }, 400);

  const radius = Math.min(Number(url.searchParams.get("radius") || 1500), 50000);
  const type = url.searchParams.get("type") || "bar";
  const limit = Math.min(Number(url.searchParams.get("limit") || 10), 20);

  const res = await fetch(`${PLACES}/places:searchNearby`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.currentOpeningHours.openNow,places.googleMapsUri",
    },
    body: JSON.stringify({
      includedTypes: [type],
      maxResultCount: limit,
      languageCode: "th",
      locationRestriction: {
        circle: { center: { latitude: lat, longitude: lng }, radius },
      },
    }),
  });

  if (!res.ok) return json({ error: "places_failed", detail: await res.text() }, 502);
  return json(await res.json());
}

// ---------- 3) Place detail: ข้อมูลร้านเดียว ----------
async function place(url, env) {
  const id = url.searchParams.get("id");
  if (!id) return json({ error: "missing_param", message: "ต้องส่ง ?id=<placeId>" }, 400);

  const res = await fetch(`${PLACES}/places/${encodeURIComponent(id)}?languageCode=th`, {
    headers: {
      "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask":
        "id,displayName,formattedAddress,location,rating,userRatingCount,currentOpeningHours,nationalPhoneNumber,websiteUri,googleMapsUri",
    },
  });

  if (!res.ok) return json({ error: "place_failed", detail: await res.text() }, 502);
  return json(await res.json());
}

// ---------- 4) Directions: เส้นทาง + ระยะเวลา ----------
async function directions(url, env) {
  const origin = url.searchParams.get("origin");
  const destination = url.searchParams.get("destination");
  if (!origin || !destination)
    return json({ error: "missing_param", message: "ต้องส่ง ?origin= &destination=" }, 400);

  const mode = (url.searchParams.get("mode") || "DRIVE").toUpperCase();

  const res = await fetch(ROUTES, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
      "X-Goog-FieldMask":
        "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.startLocation,routes.legs.endLocation",
    },
    body: JSON.stringify({
      origin: { address: origin },
      destination: { address: destination },
      travelMode: mode,
      routingPreference: mode === "DRIVE" ? "TRAFFIC_AWARE" : undefined,
      languageCode: "th",
      units: "METRIC",
    }),
  });

  if (!res.ok) return json({ error: "routes_failed", detail: await res.text() }, 502);
  return json(await res.json());
}

// ---------- router ----------
async function handleMaps(request, env, url) {
  if (!url.pathname.startsWith("/api/maps/")) return null;
  if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  if (!env.GOOGLE_MAPS_API_KEY) return noKey();

  switch (url.pathname) {
    case "/api/maps/geocode":    return geocode(url, env);
    case "/api/maps/nearby":     return nearby(url, env);
    case "/api/maps/place":      return place(url, env);
    case "/api/maps/directions": return directions(url, env);
    default:                     return json({ error: "not_found" }, 404);
  }
}
