import React, { useState, useEffect } from 'react';
import { destinationsAPI } from '../../utils/api';

export default function InspirationModal({ inspiration, onClose, onSelectDestination }) {
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    destinationsAPI.getAll()
      .then(res => {
        // Filtriraj destinacije po nazivima koje pripadaju ovoj inspiraciji
        const filtered = res.data.filter(d => inspiration.destinations.includes(d.name));
        setDestinations(filtered);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [inspiration]);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal inspiration-modal">
        <div className="modal-header">
          <h2 className="modal-title">
            <span style={{ fontSize: 24, marginRight: 8 }}>{inspiration.icon}</span>
            {inspiration.title}
          </h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="inspiration-intro" style={{ background: inspiration.gradient }}>
          <div className="inspiration-intro-icon">{inspiration.icon}</div>
          <div>
            <div className="inspiration-intro-title">{inspiration.title}</div>
            <div className="inspiration-intro-desc">{inspiration.longDesc}</div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="loading-spinner" style={{ margin: '0 auto 8px' }} />
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Pripremamo prijedloge...</div>
          </div>
        ) : destinations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🗺️</div>
            <p>Nema dostupnih destinacija za ovu inspiraciju.</p>
          </div>
        ) : (
          <div className="inspiration-dest-list">
            <div className="inspiration-section-title">
              ✨ Preporučene destinacije ({destinations.length})
            </div>
            {destinations.map(dest => (
              <div
                key={dest.id}
                className="inspiration-dest-card"
                onClick={() => onSelectDestination(dest)}
              >
                <div className="inspiration-dest-image">
                  <img src={dest.image} alt={dest.name} loading="lazy" />
                  {dest.is_favorite ? <div className="inspiration-dest-fav">⭐</div> : null}
                </div>
                <div className="inspiration-dest-body">
                  <div className="inspiration-dest-name">{dest.name}</div>
                  <div className="inspiration-dest-country">📍 {dest.country}</div>
                  <div className="inspiration-dest-desc">{dest.description}</div>
                  <div className="inspiration-dest-meta">
                    <span>🌡️ {dest.avg_temp}°C</span>
                    <span>💱 {dest.currency}</span>
                    <span>🗣️ {dest.language}</span>
                  </div>
                </div>
                <div className="inspiration-dest-cta">
                  Planiraj putovanje →
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}