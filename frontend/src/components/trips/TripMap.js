import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Boje za dane (cikla)
const DAY_COLORS = ['#1D9E75', '#378ADD', '#EF9F27', '#D4537E', '#7F77DD', '#D85A30', '#3DB8A1', '#9B59B6'];

// LocalStorage cache za geokodiranje (Nominatim ima rate limit pa cache je važan)
const CACHE_KEY = 'travelplan_geocode_cache';
const getCache = () => {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); }
  catch { return {}; }
};
const setCache = (c) => localStorage.setItem(CACHE_KEY, JSON.stringify(c));

const delay = (ms) => new Promise(r => setTimeout(r, ms));

async function geocode(query) {
  const cache = getCache();
  if (cache[query]) return cache[query];

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'hr,en' } });
    const data = await res.json();
    if (!data.length) {
      cache[query] = null;
      setCache(cache);
      return null;
    }
    const coords = {
      lat: parseFloat(data[0].lat),
      lon: parseFloat(data[0].lon),
      display: data[0].display_name
    };
    cache[query] = coords;
    setCache(cache);
    return coords;
  } catch (err) {
    console.error('Geocoding failed:', err);
    return null;
  }
}

// Custom marker s brojem
function createNumberedIcon(number, color, isAccommodation = false) {
  return L.divIcon({
    className: 'numbered-marker-wrap',
    html: `
      <div class="numbered-marker" style="background:${color};">
        <span>${isAccommodation ? '🏨' : number}</span>
      </div>
      <div class="numbered-marker-tail" style="border-top-color:${color};"></div>
    `,
    iconSize: [36, 46],
    iconAnchor: [18, 46],
    popupAnchor: [0, -46]
  });
}

// Auto-fit bounds komponenta
function FitBounds({ positions, singleZoom = 14 }) {
  const map = useMap();
  useEffect(() => {
    if (positions.length === 0) return;
    if (positions.length === 1) {
      map.setView(positions[0], singleZoom);
    } else {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [positions, map, singleZoom]);
  return null;
}

function formatDayLabel(dateString) {
  return new Date(dateString).toLocaleDateString('hr-HR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
}

export default function TripMap({ trip, activities }) {
  const [geocoded, setGeocoded] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState('all');
  const [destCoords, setDestCoords] = useState(null);
  const [destLoading, setDestLoading] = useState(false);

  // Filter aktivnosti s lokacijom + datumom
  const validActivities = useMemo(() => {
    return activities.filter(a => a.location && a.date);
  }, [activities]);

  // Grupiraj po danu
  const dayGroups = useMemo(() => {
    const groups = {};
    validActivities.forEach(a => {
      const day = new Date(a.date).toDateString();
      if (!groups[day]) groups[day] = [];
      groups[day].push(a);
    });
    // Sortiraj svaki dan po vremenu
    Object.keys(groups).forEach(day => {
      groups[day].sort((a, b) => {
        if (!a.time && !b.time) return 0;
        if (!a.time) return 1;
        if (!b.time) return -1;
        return a.time.localeCompare(b.time);
      });
    });
    return Object.entries(groups).sort(([a], [b]) => new Date(a) - new Date(b));
  }, [validActivities]);

  // Geokodiraj sve lokacije
  useEffect(() => {
    let cancelled = false;
    async function run() {
      setLoading(true);
      const result = {};
      const destination = trip.destination || trip.dest_country || '';

      // Prvo provjeri cache za sve
      const cache = getCache();
      const toFetch = [];
      validActivities.forEach(a => {
        // Kombiniramo lokaciju s destinacijom za točniji geocoding
        const query = destination ? `${a.location}, ${destination}` : a.location;
        if (cache[query] !== undefined) {
          result[a.id] = cache[query];
        } else {
          toFetch.push({ activity: a, query });
        }
      });

      // Iz cache odmah update da se prikaže nešto
      if (Object.keys(result).length > 0 && !cancelled) {
        setGeocoded({ ...result });
      }

      // Fetch ostatak s delayom (Nominatim rate limit)
      for (const { activity, query } of toFetch) {
        if (cancelled) return;
        const coords = await geocode(query);
        result[activity.id] = coords;
        if (!cancelled) {
          setGeocoded({ ...result });
        }
        await delay(1100);
      }

      if (!cancelled) setLoading(false);
    }
    run();
    return () => { cancelled = true; };
  }, [validActivities, trip]);

  // Geokodiraj samu destinaciju putovanja (fallback kad nema lokacija/aktivnosti)
  useEffect(() => {
    let cancelled = false;
    const destination = trip.destination || trip.dest_country || '';
    if (!destination) { setDestCoords(null); return; }

    async function run() {
      setDestLoading(true);
      const coords = await geocode(destination);
      if (!cancelled) {
        setDestCoords(coords);
        setDestLoading(false);
      }
    }
    run();
    return () => { cancelled = true; };
  }, [trip.destination, trip.dest_country]);

  // Aktivnosti za prikaz (filtrirano po danu)
  const visibleGroups = selectedDay === 'all'
    ? dayGroups
    : dayGroups.filter(([day]) => day === selectedDay);

  // Sve pozicije za fit bounds
  const allPositions = useMemo(() => {
    const positions = [];
    visibleGroups.forEach(([_, acts]) => {
      acts.forEach(a => {
        const coords = geocoded[a.id];
        if (coords) positions.push([coords.lat, coords.lon]);
      });
    });
    return positions;
  }, [visibleGroups, geocoded]);

  // Centar mape: destinacija putovanja ima prioritet (uvijek prikazuje to mjesto),
  // a ako ima i lociranih aktivnosti, mapa se fita na destinaciju + sve aktivnosti zajedno.
  const zagreb = [45.815, 15.9819];
  const destPosition = destCoords ? [destCoords.lat, destCoords.lon] : null;
  const fallbackCenter = destPosition || zagreb;
  const mapCenter = destPosition || (allPositions.length > 0 ? allPositions[0] : fallbackCenter);
  const mapZoom = destPosition ? 12 : (allPositions.length > 0 ? 10 : 6);

  // Pozicije za auto-fit: destinacija + sve aktivnosti (tako da je destinacija uvijek vidljiva)
  const fitPositions = useMemo(() => {
    const positions = [...allPositions];
    if (destPosition) positions.push(destPosition);
    return positions;
  }, [allPositions, destPosition]);

  const noLocatedActivities = validActivities.length === 0;

  const totalLocated = Object.values(geocoded).filter(Boolean).length;
  const totalActivities = validActivities.length;

  return (
    <div className="trip-map-wrap">
      {/* Toolbar — odabir dana */}
      {!noLocatedActivities && (
        <div className="map-toolbar">
          <div className="map-day-selector">
            <button
              className={`map-day-btn ${selectedDay === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedDay('all')}
            >
              🌍 Svi dani
            </button>
            {dayGroups.map(([day], i) => (
              <button
                key={day}
                className={`map-day-btn ${selectedDay === day ? 'active' : ''}`}
                onClick={() => setSelectedDay(day)}
                style={{
                  borderColor: selectedDay === day ? DAY_COLORS[i % DAY_COLORS.length] : undefined,
                  color: selectedDay === day ? DAY_COLORS[i % DAY_COLORS.length] : undefined
                }}
              >
                Dan {i + 1}
              </button>
            ))}
          </div>
          <div className="map-status">
            {loading ? (
              <><div className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Pretražujem lokacije... ({totalLocated} / {totalActivities})</>
            ) : (
              <>📍 {totalLocated} od {totalActivities} lokacija pronađeno</>
            )}
          </div>
        </div>
      )}

      {noLocatedActivities && (
        <div className="map-empty-banner">
          <span>🗺️</span>
          <div>
            <strong>Nema aktivnosti s lokacijama</strong>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {destLoading
                ? 'Tražim kartu destinacije...'
                : destCoords
                  ? `Prikazuje se opća karta destinacije: ${trip.destination || trip.dest_country}.`
                  : 'Dodaj aktivnosti s lokacijom da ih vidiš na karti.'}
            </div>
          </div>
        </div>
      )}

      {/* Mapa */}
      <div className="map-container-wrap">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {destPosition && (
            <Marker position={destPosition} icon={createNumberedIcon('📍', '#1D9E75')}>
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{trip.destination || trip.dest_country}</div>
                  <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>
                    {noLocatedActivities ? 'Dodaj aktivnosti s lokacijom za detaljniji prikaz.' : 'Destinacija putovanja'}
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {visibleGroups.map(([day, acts], dayIndex) => {
            // Originalni dayIndex iz pune liste dayGroups za konzistentne boje
            const fullDayIndex = dayGroups.findIndex(([d]) => d === day);
            const color = DAY_COLORS[fullDayIndex % DAY_COLORS.length];

            // Polyline koordinate
            const polylinePoints = acts
              .map(a => {
                const c = geocoded[a.id];
                return c ? [c.lat, c.lon] : null;
              })
              .filter(Boolean);

            return (
              <React.Fragment key={day}>
                {polylinePoints.length > 1 && (
                  <Polyline
                    positions={polylinePoints}
                    pathOptions={{
                      color: color,
                      weight: 4,
                      opacity: 0.7,
                      dashArray: '8 4'
                    }}
                  />
                )}
                {acts.map((activity, i) => {
                  const coords = geocoded[activity.id];
                  if (!coords) return null;
                  return (
                    <Marker
                      key={activity.id}
                      position={[coords.lat, coords.lon]}
                      icon={createNumberedIcon(i + 1, color, activity.category === 'smještaj')}
                    >
                      <Popup>
                        <div style={{ minWidth: 180 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>
                            {activity.name}
                          </div>
                          <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>
                            📍 {activity.location}
                          </div>
                          <div style={{ display: 'flex', gap: 8, fontSize: 11, color: '#888', marginBottom: 4 }}>
                            {activity.time && <span>🕐 {activity.time}</span>}
                            <span style={{ textTransform: 'capitalize' }}>{activity.category}</span>
                          </div>
                          {parseFloat(activity.price) > 0 && (
                            <div style={{ fontSize: 13, fontWeight: 600, color: '#1D9E75' }}>
                              €{parseFloat(activity.price).toFixed(0)}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </React.Fragment>
            );
          })}

          {fitPositions.length > 0 && (
            <FitBounds positions={fitPositions} singleZoom={destPosition && allPositions.length === 0 ? 12 : 14} />
          )}
        </MapContainer>
      </div>

      {/* Lista aktivnosti ispod mape */}
      <div className="map-legend">
        {visibleGroups.map(([day, acts], i) => {
          const fullDayIndex = dayGroups.findIndex(([d]) => d === day);
          const color = DAY_COLORS[fullDayIndex % DAY_COLORS.length];
          return (
            <div key={day} className="map-legend-day">
              <div className="map-legend-day-header">
                <span className="map-legend-day-dot" style={{ background: color }} />
                <strong>{formatDayLabel(day)}</strong>
                <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                  · {acts.length} {acts.length === 1 ? 'lokacija' : 'lokacija'}
                </span>
              </div>
              <div className="map-legend-list">
                {acts.map((a, idx) => {
                  const coords = geocoded[a.id];
                  return (
                    <div key={a.id} className={`map-legend-item ${!coords ? 'missing' : ''}`}>
                      <div className="map-legend-number" style={{ background: color }}>
                        {a.category === 'smještaj' ? '🏨' : idx + 1}
                      </div>
                      <div className="map-legend-info">
                        <div className="map-legend-name">{a.name}</div>
                        <div className="map-legend-location">
                          📍 {a.location}
                          {a.time && <> · 🕐 {a.time}</>}
                          {!coords && !loading && <> · <span style={{ color: 'var(--danger)' }}>nije pronađeno</span></>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}