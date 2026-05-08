import { useState } from 'react';
import { toast } from '../toast';
import { formatTime, getInitials } from '../utils';
import ISSMap from './ISSMap';

function getLocationName(lat, lon) {
  if (lat == null) return '—';
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  const absLat = Math.abs(lat);
  if (absLat > 60) return `Polar Region`;
  if (lon > -20 && lon < 55 && lat > -40 && lat < 40) return 'Over Africa';
  if (lon > 55 && lon < 150 && lat > -15 && lat < 55) return 'Over Asia';
  if (lon > -180 && lon < -60 && lat > 10 && lat < 75) return 'Over North America';
  if (lon > -80 && lon < -35 && lat > -60 && lat < 10) return 'Over South America';
  if (lon > 110 && lon < 180 && lat < -10) return 'Over Oceania';
  if (lon > -30 && lon < 50 && lat > 35 && lat < 75) return 'Over Europe';
  return `Ocean (${lat.toFixed(1)}°${latDir}, ${lon.toFixed(1)}°${lonDir})`;
}

export default function ISSSection({ issData = {} }) {
  const { position, positions, astronauts, loading, error, refresh = () => {} } = issData;
  const [autoRefresh, setAutoRefresh] = useState(true);

  const handleRefresh = () => { refresh(); toast.info('ISS position refreshed'); };

  return (
    <div className="iss-main-card">
      {/* Card header */}
      <div className="iss-main-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="iss-main-title">🛸 ISS Live Tracking</span>
          <span className="live-badge"><span className="live-dot" />LIVE</span>
        </div>
        <div className="iss-actions">
          <button className="btn btn-outline btn-sm" onClick={handleRefresh}>🔄 Refresh Now</button>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setAutoRefresh(a => !a)}
            style={{ color: autoRefresh ? 'var(--green)' : 'var(--text3)' }}
          >
            Auto-Refresh: {autoRefresh ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {error && (
        <div className="error-box" style={{ marginBottom: 12 }}>
          <p>⚠️ {error}</p>
          <button className="btn btn-outline btn-sm" style={{ marginTop: 8 }} onClick={handleRefresh}>Retry</button>
        </div>
      )}

      {/* 4 mini stat cards */}
      <div className="mini-stats">
        <div className="mini-stat">
          <div className="mini-stat-label">Latitude / Longitude</div>
          <div className="mini-stat-value">
            {position ? `${position.lat.toFixed(3)}, ${position.lon.toFixed(3)}` : '—'}
          </div>
        </div>
        <div className="mini-stat">
          <div className="mini-stat-label">Speed</div>
          <div className="mini-stat-value">
            {position ? `${Math.round(position.speed).toLocaleString()} km/h` : '—'}
          </div>
        </div>
        <div className="mini-stat">
          <div className="mini-stat-label">Nearest Place</div>
          <div className="mini-stat-value" style={{ fontSize: '0.8rem', lineHeight: 1.4 }}>
            {position ? getLocationName(position.lat, position.lon) : '—'}
          </div>
        </div>
        <div className="mini-stat">
          <div className="mini-stat-label">Tracked Positions</div>
          <div className="mini-stat-value">{positions ? positions.length : 0}</div>
        </div>
      </div>

      {/* Full-width map */}
      <div className="map-wrapper-new">
        <ISSMap positions={positions || []} position={position} />
      </div>

      {/* Crew chips below map */}
      {astronauts && (
        <div className="crew-below">
          <div className="crew-below-label">
            👨‍🚀 Crew in Space
            <span className="badge">{astronauts.number} people</span>
          </div>
          <div className="crew-chips">
            {(astronauts.people || []).map((p, i) => (
              <div className="crew-chip" key={i}>
                <div className="av">{getInitials(p.name)}</div>
                <span style={{ color: 'var(--text2)' }}>{p.name}</span>
              </div>
            ))}
          </div>
          {position && (
            <div style={{ marginTop: 10, fontSize: '0.72rem', color: 'var(--text3)' }}>
              Last updated: {formatTime(position.ts)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
