export default async function handler(req, res) {
  try {
    const r = await fetch('http://api.open-notify.org/astros.json');
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    const data = await r.json();
    // Cache for 5 minutes — crew doesn't change often
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=60');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).json(data);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
