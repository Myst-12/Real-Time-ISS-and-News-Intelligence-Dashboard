export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=10, stale-while-revalidate=5');

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544', {
      signal: controller.signal,
      headers: { 'User-Agent': 'ISS-Dashboard/1.0' },
    });
    clearTimeout(timeout);

    if (!r.ok) {
      return res.status(r.status).json({ error: `upstream ${r.status}` });
    }

    const data = await r.json();
    return res.status(200).json(data);
  } catch (e) {
    // Fallback: try open-notify
    try {
      const r2 = await fetch('http://api.open-notify.org/iss-now.json');
      const j = await r2.json();
      // Normalize to wheretheiss.at shape
      return res.status(200).json({
        latitude: j.iss_position.latitude,
        longitude: j.iss_position.longitude,
        timestamp: j.timestamp,
        velocity: 27600, // approximate
      });
    } catch (e2) {
      return res.status(500).json({ error: e.message });
    }
  }
}
