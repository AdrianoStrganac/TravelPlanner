import React, { useState, useEffect } from 'react';
import { destinationsAPI } from '../../utils/api';

const CONTINENTS = ['Sve', 'Europa', 'Azija', 'Sjeverna Amerika', 'Afrika', 'Australija', 'Azija/Europa'];

export default function DestinationPicker({ selected, onSelect, onClose }) {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [continent, setContinent] = useState('Sve');

  const fetchDestinations = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (continent !== 'Sve') params.continent = continent;
      const res = await destinationsAPI.getAll(params);
      setDestinations(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchDestinations, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [search, continent]);

  const handleToggleFavorite = async (e, dest) => {
    e.stopPropagation();
    try {
      const res = await destinationsAPI.toggleFavorite(dest.id);
      setDestinations(destinations.map(d =>
        d.id === dest.id ? { ...d, is_favorite: res.data.is_favorite ? 1 : 0 } : d
      ));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal dest-picker-modal">
        <div className="modal-header">
          <h2 className="modal-title">🌍 Odaberite destinaciju</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="dest-picker-toolbar">
          <div className="dest-search-box">
            <span>🔍</span>
            <input
              placeholder="Pretraži destinacije..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
          <div className="dest-continent-pills">
            {CONTINENTS.map(c => (
              <button
                key={c}
                className={`dest-continent-pill ${continent === c ? 'active' : ''}`}
                onClick={() => setContinent(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
            <div className="loading-spinner" style={{ margin: '0 auto 8px' }} />
            Učitavanje...
          </div>
        ) : destinations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
            Nema rezultata za "{search}"
          </div>
        ) : (
          <div className="dest-picker-grid">
            {destinations.map(dest => (
              <div
                key={dest.id}
                className={`dest-card ${selected?.id === dest.id ? 'selected' : ''}`}
                onClick={() => { onSelect(dest); onClose(); }}
              >
                <div className="dest-card-image">
                  <img src={dest.image} alt={dest.name} loading="lazy" />
                  <div className="dest-card-overlay" />
                  <button
                    className={`dest-favorite-btn ${dest.is_favorite ? 'active' : ''}`}
                    onClick={(e) => handleToggleFavorite(e, dest)}
                    title={dest.is_favorite ? 'Ukloni iz favorita' : 'Dodaj u favorite'}
                  >
                    {dest.is_favorite ? '⭐' : '☆'}
                  </button>
                  {selected?.id === dest.id && (
                    <div className="dest-card-check">✓</div>
                  )}
                </div>
                <div className="dest-card-body">
                  <div className="dest-card-name">{dest.name}</div>
                  <div className="dest-card-country">📍 {dest.country}</div>
                  <div className="dest-card-meta">
                    <span>🌡️ {dest.avg_temp}°C</span>
                    <span>💱 {dest.currency}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}