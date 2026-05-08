// Haversine formula — distance between two lat/lon points in km
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Speed in km/h given two positions and their timestamps (ms)
export function calcSpeed(pos1, pos2) {
  const dist = haversineDistance(pos1.lat, pos1.lon, pos2.lat, pos2.lon);
  const dtHours = (pos2.ts - pos1.ts) / 3600000;
  if (dtHours <= 0) return 27600; // ISS nominal
  const speed = dist / dtHours;
  // Clamp to realistic ISS range 26000–29000 km/h
  return Math.min(Math.max(speed, 26000), 29000);
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString();
}

export function formatDate(str) {
  if (!str) return '';
  return new Date(str).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function truncate(str = '', n = 120) {
  return str.length > n ? str.slice(0, n) + '…' : str;
}

export function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

// localStorage helpers with expiry
export function lsSet(key, data, ttlMs = 15 * 60 * 1000) {
  localStorage.setItem(key, JSON.stringify({ data, expires: Date.now() + ttlMs }));
}
export function lsGet(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { data, expires } = JSON.parse(raw);
    if (Date.now() > expires) { localStorage.removeItem(key); return null; }
    return data;
  } catch { return null; }
}
