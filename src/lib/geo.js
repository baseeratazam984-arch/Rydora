const NOMINATIM = "https://nominatim.openstreetmap.org";
const OSRM = "https://router.project-osrm.org";
const UA = "RYDORA/1.0 (ride booking platform; contact@rydora.app)";

const routeCache = new Map();
const searchCache = new Map();
const reverseCache = new Map();

const LOCAL_PLACES = [
  { name: "Jinnah International Airport", address: "Airport Road, Karachi", lat: 24.9065, lng: 67.1608 },
  { name: "Clifton Beach", address: "Clifton, Karachi", lat: 24.8138, lng: 67.0305 },
  { name: "Dolmen Mall Clifton", address: "Marine Drive, Clifton, Karachi", lat: 24.8133, lng: 67.0322 },
  { name: "Aga Khan University Hospital", address: "Stadium Road, Karachi", lat: 24.8932, lng: 67.0742 },
  { name: "Karachi Expo Centre", address: "University Road, Gulshan-e-Iqbal, Karachi", lat: 24.9206, lng: 67.0942 },
  { name: "Port Grand", address: "Nagar Chowrangi, Karachi", lat: 24.8466, lng: 66.9966 },
  { name: "Frere Hall", address: "Civil Lines, Karachi", lat: 24.8466, lng: 67.0337 },
  { name: "National Stadium Karachi", address: "Gulshan-e-Iqbal, Karachi", lat: 24.8923, lng: 67.0643 },
  { name: "Saddar", address: "Saddar Town, Karachi", lat: 24.8607, lng: 67.021 },
  { name: "Tariq Road", address: "PECHS, Karachi", lat: 24.8723, lng: 67.0573 },
  { name: "Gulshan-e-Iqbal", address: "Gulshan-e-Iqbal, Karachi", lat: 24.9206, lng: 67.0822 },
  { name: "DHA Phase 6", address: "DHA, Karachi", lat: 24.8051, lng: 67.0688 },
  { name: "Bahria Town Karachi", address: "Super Highway, Karachi", lat: 25.0004, lng: 67.2936 },
  { name: "North Nazimabad", address: "North Nazimabad, Karachi", lat: 24.9425, lng: 67.0332 },
  { name: "Allama Iqbal International Airport", address: "Airport Road, Lahore", lat: 31.5216, lng: 74.4036 },
  { name: "Packages Mall", address: "Walton Road, Lahore", lat: 31.4721, lng: 74.3559 },
  { name: "Emporium Mall", address: "Johar Town, Lahore", lat: 31.4669, lng: 74.2646 },
  { name: "Liberty Market", address: "Gulberg, Lahore", lat: 31.5125, lng: 74.3479 },
  { name: "Gulberg", address: "Gulberg, Lahore", lat: 31.5204, lng: 74.3587 },
  { name: "Johar Town", address: "Johar Town, Lahore", lat: 31.4697, lng: 74.2728 },
  { name: "DHA Lahore", address: "DHA, Lahore", lat: 31.4697, lng: 74.4122 },
  { name: "Badshahi Mosque", address: "Walled City, Lahore", lat: 31.5881, lng: 74.3095 },
  { name: "Fortress Stadium", address: "Cantonment, Lahore", lat: 31.5676, lng: 74.3491 },
  { name: "Wagah Border", address: "Wagah, Lahore", lat: 31.6047, lng: 74.5727 },
  { name: "Islamabad International Airport", address: "Islamabad", lat: 33.5607, lng: 72.8516 },
  { name: "Centaurus Mall", address: "F-8, Islamabad", lat: 33.7077, lng: 73.0498 },
  { name: "Faisal Mosque", address: "F-6, Islamabad", lat: 33.7294, lng: 73.0376 },
  { name: "Blue Area", address: "Jinnah Avenue, Islamabad", lat: 33.7215, lng: 73.0641 },
  { name: "DHA Islamabad", address: "DHA Phase 2, Islamabad", lat: 33.5217, lng: 73.1619 },
  { name: "Bahria Town Islamabad", address: "Bahria Town, Rawalpindi", lat: 33.5217, lng: 73.0917 },
  { name: "Rawalpindi Railway Station", address: "Rawalpindi", lat: 33.6031, lng: 73.0482 },
  { name: "Murree", address: "Murree, Punjab", lat: 33.907, lng: 73.3943 },
  { name: "Faisalabad Clock Tower", address: "Clock Tower, Faisalabad", lat: 31.4187, lng: 73.0791 },
  { name: "Multan Cantt", address: "Multan Cantonment, Multan", lat: 30.1978, lng: 71.4697 },
  { name: "Peshawar Saddar", address: "Saddar, Peshawar", lat: 34.0086, lng: 71.5785 },
  { name: "Quetta Cantt", address: "Quetta Cantonment, Quetta", lat: 30.1798, lng: 66.975 },
];

export function haversineKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function localSearch(query) {
  const q = query.trim().toLowerCase();
  return LOCAL_PLACES.filter(
    (place) =>
      place.name.toLowerCase().includes(q) || place.address.toLowerCase().includes(q),
  ).slice(0, 8);
}

function cached(map, key) {
  const item = map.get(key);
  if (item && Date.now() - item.at < 5 * 60 * 1000) return item.value;
  return null;
}

function store(map, key, value) {
  if (map.size > 300) map.clear();
  map.set(key, { value, at: Date.now() });
}

export async function searchPlaces(query, near = null) {
  const q = String(query || "").trim();
  if (q.length < 2) return [];
  const cacheKey = `${q}|${near?.lat || ""},${near?.lng || ""}`;
  const hit = cached(searchCache, cacheKey);
  if (hit) return hit;

  const local = localSearch(q).map((place) => ({
    id: `local:${place.lat},${place.lng}`,
    label: place.name,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    source: "local",
  }));

  let remote = [];
  try {
    const params = new URLSearchParams({
      q,
      format: "jsonv2",
      addressdetails: "1",
      limit: "6",
      countrycodes: "pk",
      "accept-language": "en",
      email: "contact@rydora.app",
    });
    if (near?.lat && near?.lng) {
      params.set("viewbox", `${near.lng - 1.2},${near.lat + 1.2},${near.lng + 1.2},${near.lat - 1.2}`);
      params.set("bounded", "0");
    }
    const response = await fetch(`${NOMINATIM}/search?${params}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (response.ok) {
      const data = await response.json();
      remote = (Array.isArray(data) ? data : []).map((item) => ({
        id: `osm:${item.osm_type}:${item.osm_id}`,
        label: item.name || item.display_name?.split(",")[0] || q,
        address: item.display_name || "",
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: "osm",
      }));
    }
  } catch {
    // Offline or provider unavailable — local landmark index remains available.
  }

  const seen = new Set();
  const results = [...local, ...remote].filter((place) => {
    if (!Number.isFinite(place.lat) || !Number.isFinite(place.lng)) return false;
    const key = `${place.label.toLowerCase()}|${place.lat.toFixed(3)}|${place.lng.toFixed(3)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 8);

  store(searchCache, cacheKey, results);
  return results;
}

export async function reverseGeocode(lat, lng) {
  const key = `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
  const hit = cached(reverseCache, key);
  if (hit) return hit;

  let address = "";
  let label = "";
  try {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: "jsonv2",
      zoom: "18",
      "accept-language": "en",
      email: "contact@rydora.app",
    });
    const response = await fetch(`${NOMINATIM}/reverse?${params}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (response.ok) {
      const data = await response.json();
      address = data.display_name || "";
      label = data.name || address.split(",")[0] || "";
    }
  } catch {
    // Use a coordinate label below.
  }

  if (!address) {
    address = `Pinned location (${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)})`;
    label = "Pinned location";
  }

  const result = { label, address, lat: Number(lat), lng: Number(lng), source: "reverse" };
  store(reverseCache, key, result);
  return result;
}

export async function routeBetween(pickup, destination) {
  if (!pickup || !destination) {
    throw new Error("Pickup and destination are required.");
  }
  const key = `${pickup.lat.toFixed(5)},${pickup.lng.toFixed(5)}→${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`;
  const hit = cached(routeCache, key);
  if (hit) return hit;

  const straight = haversineKm(pickup, destination);
  let result = {
    distanceKm: Math.round(straight * 1.32 * 10) / 10,
    durationMin: Math.max(2, Math.round((straight * 1.32) / 22 * 60)),
    route: [
      { lat: pickup.lat, lng: pickup.lng },
      { lat: destination.lat, lng: destination.lng },
    ],
    provider: "estimate",
  };

  try {
    const url = `${OSRM}/route/v1/driving/${pickup.lng},${pickup.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson&steps=false`;
    const response = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(7000),
      cache: "no-store",
    });
    if (response.ok) {
      const data = await response.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates?.length) {
        let points = route.geometry.coordinates.map(([lng, lat]) => ({
          lat: Number(lat),
          lng: Number(lng),
        }));
        if (points.length > 400) {
          const step = Math.ceil(points.length / 400);
          points = points.filter((_, index) => index % step === 0 || index === points.length - 1);
        }
        result = {
          distanceKm: Math.round((route.distance / 1000) * 10) / 10,
          durationMin: Math.max(1, Math.round(route.duration / 60)),
          route: points,
          provider: "osrm",
        };
      }
    }
  } catch {
    // Fall back to the great-circle estimate above.
  }

  store(routeCache, key, result);
  return result;
}
