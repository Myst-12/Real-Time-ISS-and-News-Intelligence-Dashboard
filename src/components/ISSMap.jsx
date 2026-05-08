import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Custom ISS marker icon
const ISS_ICON = L.divIcon({
  className: '',
  html: `<div style="
    width:36px;height:36px;
    background:linear-gradient(135deg,#6382ff,#a78bfa);
    border-radius:50%;border:2px solid #fff;
    display:flex;align-items:center;justify-content:center;
    font-size:18px;box-shadow:0 0 16px rgba(99,130,255,0.7);
    animation:none;
  ">🛸</div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
});

const TRAIL_ICON = L.divIcon({
  className: '',
  html: `<div style="width:8px;height:8px;background:#6382ff;border-radius:50%;opacity:0.5;"></div>`,
  iconSize: [8, 8],
  iconAnchor: [4, 4],
});

export default function ISSMap({ positions, position }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const polylineRef = useRef(null);
  const trailMarkersRef = useRef([]);

  useEffect(() => {
    if (mapInstanceRef.current) return;
    const map = L.map(mapRef.current, {
      center: [0, 0],
      zoom: 2,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd', maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;
    return () => { map.remove(); mapInstanceRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !position) return;

    // Update or create ISS marker
    if (markerRef.current) {
      markerRef.current.setLatLng([position.lat, position.lon]);
    } else {
      markerRef.current = L.marker([position.lat, position.lon], { icon: ISS_ICON })
        .addTo(map)
        .bindPopup(`<b>🛸 ISS</b><br>Lat: ${position.lat.toFixed(4)}°<br>Lon: ${position.lon.toFixed(4)}°`);
    }

    // Update polyline
    const latlngs = positions.map(p => [p.lat, p.lon]);
    if (polylineRef.current) {
      polylineRef.current.setLatLngs(latlngs);
    } else {
      polylineRef.current = L.polyline(latlngs, {
        color: '#6382ff', weight: 2.5, opacity: 0.7, dashArray: '6 4',
      }).addTo(map);
    }

    // Trail dots
    trailMarkersRef.current.forEach(m => m.remove());
    trailMarkersRef.current = positions.slice(0, -1).map(p =>
      L.marker([p.lat, p.lon], { icon: TRAIL_ICON })
        .addTo(map)
        .bindTooltip(`${p.lat.toFixed(3)}, ${p.lon.toFixed(3)}`, { direction: 'top' })
    );

    // Pan map to ISS
    map.setView([position.lat, position.lon], map.getZoom() < 2 ? 2 : map.getZoom());
  }, [position, positions]);

  return (
    <div className="map-wrapper-new">
      <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
    </div>
  );
}
