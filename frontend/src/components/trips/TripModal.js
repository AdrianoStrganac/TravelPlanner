import React, { useState } from 'react';
import { tripsAPI } from '../../utils/api';
import DestinationPicker from './DestinationPicker';

export default function TripModal({ trip, initialDestination, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: trip?.name || '',
    description: trip?.description || '',
    start_date: trip?.start_date ? trip.start_date.split('T')[0] : '',
    end_date: trip?.end_date ? trip.end_date.split('T')[0] : '',
    budget: trip?.budget || ''
  });
  const [selectedDest, setSelectedDest] = useState(
    trip?.destination_id
      ? { id: trip.destination_id, name: trip.destination, image: trip.dest_image, country: trip.dest_country }
      : (initialDestination || null)
  );
  const [showPicker, setShowPicker] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    // Ako je novi start_date nakon trenutnog end_date, resetiraj end_date
    if (name === 'start_date' && next.end_date && new Date(value) > new Date(next.end_date)) {
      next.end_date = '';
    }
    setForm(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (new Date(form.start_date) > new Date(form.end_date)) {
      return setError('Datum završetka mora biti nakon datuma početka');
    }
    setLoading(true);
    try {
      const data = {
        ...form,
        destination: selectedDest?.name || '',
        destination_id: selectedDest?.id || null
      };
      
      let saved;
      if (trip) {
        const res = await tripsAPI.update(trip.id, data);
        saved = res.data;
        } else {
        const res = await tripsAPI.create(data);
        saved = res.data;
      }
      onSaved(saved);

      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Greška pri spremanju');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <div className="modal-header">
            <h2 className="modal-title">{trip ? 'Uredi putovanje' : 'Novo putovanje'}</h2>
            <button className="btn-icon" onClick={onClose}>✕</button>
          </div>

          {error && <div className="form-error">⚠️ {error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Naziv putovanja *</label>
              <input className="form-input" name="name" value={form.name} onChange={handleChange} placeholder="npr. Ljetovanje u Italiji" required />
            </div>

            {/* Destination picker */}
            <div className="form-group">
              <label className="form-label">Destinacija</label>
              {selectedDest ? (
                <div className="dest-selected-preview" onClick={() => setShowPicker(true)}>
                  <img src={selectedDest.image} alt={selectedDest.name} />
                  <div className="dest-selected-info">
                    <div className="dest-selected-name">{selectedDest.name}</div>
                    <div className="dest-selected-country">{selectedDest.country}</div>
                  </div>
                  <div className="dest-selected-actions">
                    <button type="button" className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); setShowPicker(true); }}>Promijeni</button>
                    <button type="button" className="btn-icon" onClick={(e) => { e.stopPropagation(); setSelectedDest(null); }}>✕</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="dest-pick-btn" onClick={() => setShowPicker(true)}>
                  <span>🌍</span>
                  <span>Odaberi destinaciju</span>
                  <span className="dest-pick-arrow">→</span>
                </button>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Datum početka *</label>
                <input className="form-input" type="date" name="start_date" value={form.start_date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label className="form-label">Datum završetka *</label>
                <input className="form-input" type="date" name="end_date" value={form.end_date} onChange={handleChange} min={form.start_date || undefined} required />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Budžet (€)</label>
              <input className="form-input" type="number" name="budget" value={form.budget} onChange={handleChange} placeholder="0" min="0" />
            </div>

            <div className="form-group">
              <label className="form-label">Opis</label>
              <input className="form-input" name="description" value={form.description} onChange={handleChange} placeholder="Kratki opis putovanja..." />
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={onClose}>Odustani</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? '⏳ Spremanje...' : 'Spremi putovanje'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {showPicker && (
        <DestinationPicker
          selected={selectedDest}
          onSelect={(dest) => setSelectedDest(dest)}
          onClose={() => setShowPicker(false)}
        />
      )}
    </>
  );
}
