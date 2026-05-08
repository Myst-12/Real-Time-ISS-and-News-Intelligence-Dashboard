import { useState, useEffect, useCallback, useRef } from 'react';
import { calcSpeed, lsGet, lsSet } from './utils';

// Fallback chain — tried in order until one succeeds
const ISS_ENDPOINTS = [
  // Primary: HTTPS, CORS, returns velocity natively
  async () => {
    const r = await fetch('https://api.wheretheiss.at/v1/satellites/25544');
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    return { lat: parseFloat(j.latitude), lon: parseFloat(j.longitude), ts: j.timestamp * 1000, speed: parseFloat(j.velocity) };
  },
  // Fallback 1: open-notify via HTTPS CORS proxy
  async () => {
    const r = await fetch('https://corsproxy.io/?url=http://api.open-notify.org/iss-now.json');
    if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    return { lat: parseFloat(j.iss_position.latitude), lon: parseFloat(j.iss_position.longitude), ts: j.timestamp * 1000, speed: null };
  },
  // Fallback 2: allorigins proxy
  async () => {
    const r = await fetch('https://api.allorigins.win/get?url=' + encodeURIComponent('http://api.open-notify.org/iss-now.json'));
    if (!r.ok) throw new Error(r.status);
    const wrapper = await r.json();
    const j = JSON.parse(wrapper.contents);
    return { lat: parseFloat(j.iss_position.latitude), lon: parseFloat(j.iss_position.longitude), ts: j.timestamp * 1000, speed: null };
  },
];

const MAX_POSITIONS = 15;
const MAX_SPEEDS = 30;
const POLL_MS = 15000; // 15 seconds — only ONE hook instance now, no rate-limit risk
const ASTROS_URLS = [
  'https://api.open-notify.org/astros.json',
  'https://corsproxy.io/?url=http://api.open-notify.org/astros.json',
];

export function useISS() {
  const [position, setPosition] = useState(null);
  const [positions, setPositions] = useState([]);
  const [speeds, setSpeeds] = useState([]);
  const [speedHistory, setSpeedHistory] = useState([]);
  const [astronauts, setAstronauts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const prevRef = useRef(null);
  const fetchingRef = useRef(false); // guard against parallel calls in StrictMode

  const fetchPosition = useCallback(async () => {
    if (fetchingRef.current) return; // skip if already in-flight
    fetchingRef.current = true;
    try {
      let data = null;
      for (const attempt of ISS_ENDPOINTS) {
        try { data = await attempt(); break; } catch { continue; }
      }
      if (!data) throw new Error('All ISS endpoints failed');

      const { lat, lon, ts } = data;
      // Always use Haversine when we have a prev point — the API velocity is
      // perfectly constant (~27,600) making the graph flat. Haversine shows
      // real variation from orbital eccentricity + timing differences.
      let speed;
      if (prevRef.current) {
        speed = calcSpeed(prevRef.current, { lat, lon, ts });
      } else {
        // First point: use API velocity as seed (no prev pos yet)
        speed = data.speed ?? 27600;
      }
      prevRef.current = { lat, lon, ts };

      setPosition({ lat, lon, ts, speed });
      setPositions(prev => [...prev, { lat, lon, ts }].slice(-MAX_POSITIONS));
      setSpeeds(prev => [...prev, speed].slice(-MAX_SPEEDS));
      setSpeedHistory(prev =>
        [...prev, { time: new Date(ts).toLocaleTimeString(), speed: Math.round(speed) }].slice(-MAX_SPEEDS)
      );
      setError(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, []);

  const fetchAstronauts = useCallback(async () => {
    for (const url of ASTROS_URLS) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const json = await res.json();
        setAstronauts(json);
        return;
      } catch {
        continue;
      }
    }
    // Static fallback so the panel isn't empty
    setAstronauts({
      number: 7,
      people: [
        { name: 'Oleg Kononenko', craft: 'ISS' },
        { name: 'Nikolai Chub', craft: 'ISS' },
        { name: 'Tracy Caldwell Dyson', craft: 'ISS' },
        { name: 'Matthew Dominick', craft: 'ISS' },
        { name: 'Michael Barratt', craft: 'ISS' },
        { name: 'Jeanette Epps', craft: 'ISS' },
        { name: 'Alexander Grebenkin', craft: 'ISS' },
      ],
    });
  }, []);

  useEffect(() => {
    fetchPosition();
    fetchAstronauts();
    const interval = setInterval(fetchPosition, POLL_MS);
    return () => clearInterval(interval);
  }, [fetchPosition, fetchAstronauts]);

  return {
    position, positions, speeds, speedHistory,
    astronauts, loading, error,
    refresh: fetchPosition,
  };
}


export function useNews(category = 'top') {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // newsdata.io uses different category names
  const toNewsdataCategory = (cat) => {
    const map = { general: 'top', general_news: 'top' };
    return map[cat] || cat; // technology, science, health, business, entertainment, sports, top all work directly
  };

  const fetchNews = useCallback(async (cat) => {
    const cacheKey = `newsdata_${cat}`;
    const cached = lsGet(cacheKey);
    if (cached) { setArticles(cached); return; }

    setLoading(true); setError(null);
    try {
      const key = import.meta.env.VITE_NEWS_API_KEY;
      if (!key) throw new Error('No API key — add VITE_NEWS_API_KEY to .env');
      const ndCat = toNewsdataCategory(cat);
      const res = await fetch(
        `https://newsdata.io/api/1/news?apikey=${key}&category=${ndCat}&language=en&size=10`
      );
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.results?.message || `newsdata.io error ${res.status}`);
      }
      const json = await res.json();
      if (json.status !== 'success') throw new Error(json.results?.message || 'API error');

      // Normalise newsdata.io response → unified shape used by NewsCard
      const arts = (json.results || []).map(a => ({
        title: a.title,
        description: a.description || a.content?.slice(0, 200) || '',
        url: a.link,
        urlToImage: a.image_url || null,
        source: { name: a.source_id || a.source_name || 'Unknown' },
        author: Array.isArray(a.creator) ? a.creator.join(', ') : (a.creator || ''),
        publishedAt: a.pubDate,
        category: Array.isArray(a.category) ? a.category[0] : a.category,
      }));

      lsSet(cacheKey, arts);
      setArticles(arts);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchNews(category); }, [category, fetchNews]);

  return { articles, loading, error, refresh: () => fetchNews(category) };
}

