import React, { useState } from 'react';
import { activitiesAPI } from '../../utils/api';

const CATEGORIES = ['smještaj', 'prijevoz', 'hrana', 'atrakcija', 'kupovina', 'ostalo'];

export function formatDuration(minutes) {
  if (!minutes || minutes <= 0 || isNaN(minutes)) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}min`;
  if (h) return `${h}h`;
  return `${m}min`;
}

// Pomoćna: koja polja prikazati za koju kategoriju
function getDateConfig(category) {
  if (category === 'smještaj') {
    return { mode: 'range', dateRequired: true, helpText: 'Datum check-ina i check-outa' };
  }
  if (category === 'hrana' || category === 'prijevoz') {
    return { mode: 'optional', dateRequired: false, helpText: 'Opcionalno - ako se događa određenog dana' };
  }
  // atrakcija, kupovina, ostalo
  return { mode: 'single', dateRequired: false, helpText: '' };
}

export default function ActivityModal({ activity, tripId, tripStartDate, tripEndDate, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: activity?.name || '',
    description: activity?.description || '',
    category: activity?.category || 'ostalo',
    price: activity?.price || '',
    date: activity?.date ? activity.date.split('T')[0] : '',
    end_date: activity?.end_date ? activity.end_date.split('T')[0] : '',
    time: activity?.time || '',
    end_time: activity?.end_time || '',
    duration_minutes: activity?.duration_minutes ?? '',
    location: activity?.location || ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const config = getDateConfig(form.category);
  const tripStart = tripStartDate?.split('T')[0];
  const tripEnd = tripEndDate?.split('T')[0];

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    // Reset polja kad se promijeni kategorija (npr. smještaj -> hrana)
    if (name === 'category') {
      const newConfig = getDateConfig(value);
      if (newConfig.mode !== 'range') {
        next.end_date = '';
        next.end_time = '';
      }
    }
    // Ako je novi date nakon end_date, resetiraj end_date
    if (name === 'date' && next.end_date && new Date(value) > new Date(next.end_date)) {
      next.end_date = '';
    }
    setForm(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validacija datuma — mora biti u rasponu putovanja (ako je postavljen)
    if (form.date && tripStart && tripEnd) {
      const d = new Date(form.date);
      if (d < new Date(tripStart) || d > new Date(tripEnd)) {
        return setError('Datum mora biti unutar trajanja putovanja');
      }
    }
    if (form.end_date && tripStart && tripEnd) {
      const d = new Date(form.end_date);
      if (d < new Date(tripStart) || d > new Date(tripEnd)) {
        return setError('Datum završetka mora biti unutar trajanja putovanja');
      }
    }
    if (config.mode === 'range' && form.date && form.end_date) {
      if (new Date(form.end_date) < new Date(form.date)) {
        return setError('Datum check-outa mora biti nakon check-ina');
      }
    }
    if (config.dateRequired && !form.date) {
      return setError('Datum je obavezan za ovu kategoriju');
    }

    setLoading(true);
    try {
      const data = {
        trip_id: tripId,
        name: form.name,
        description: form.description,
        category: form.category,
        price: parseFloat(form.price) || 0,
        date: form.date || null,
        end_date: config.mode === 'range' ? (form.end_date || null) : null,
        time: form.time,
        end_time: config.mode === 'range' ? form.end_time : '',
        duration_minutes: config.mode !== 'range' && form.duration_minutes !== '' ? parseInt(form.duration_minutes, 10) : null,
        location: form.location
      };
      if (activity) {
        await activitiesAPI.update(activity.id, data);
      } else {
        await activitiesAPI.create(data);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.message || 'Greška pri spremanju');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">{activity ? 'Uredi aktivnost' : 'Nova aktivnost'}</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        {error && <div className="form-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Naziv aktivnosti *</label>
            <input className="form-input" name="name" value={form.name} onChange={handleChange}
              placeholder={form.category === 'smještaj' ? 'npr. Hotel Roma Centro' : 'npr. Koloseum tura'} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Kategorija</label>
              <select className="form-select" name="category" value={form.category} onChange={handleChange}>
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Cijena (€)</label>
              <input className="form-input" type="number" name="price" value={form.price} onChange={handleChange} placeholder="0" min="0" step="0.01" />
            </div>
          </div>

          {/* Different date forms by category */}
          {config.mode === 'range' && (
            <>
              <div className="form-help">📍 {config.helpText}</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Check-in datum *</label>
                  <input className="form-input" type="date" name="date" value={form.date} onChange={handleChange}
                    min={tripStart} max={tripEnd} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Check-in vrijeme</label>
                  <input className="form-input" type="time" name="time" value={form.time} onChange={handleChange} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Check-out datum</label>
                  <input className="form-input" type="date" name="end_date" value={form.end_date} onChange={handleChange}
                    min={form.date || tripStart} max={tripEnd} />
                </div>
                <div className="form-group">
                  <label className="form-label">Check-out vrijeme</label>
                  <input className="form-input" type="time" name="end_time" value={form.end_time} onChange={handleChange} />
                </div>
              </div>
            </>
          )}

          {config.mode === 'optional' && (
            <>
              <div className="form-help">📍 {config.helpText}</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Datum</label>
                  <input className="form-input" type="date" name="date" value={form.date} onChange={handleChange}
                    min={tripStart} max={tripEnd} />
                </div>
                <div className="form-group">
                  <label className="form-label">Vrijeme</label>
                  <input className="form-input" type="time" name="time" value={form.time} onChange={handleChange} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Predviđeno trajanje (opcionalno)</label>
                <input className="form-input" type="number" name="duration_minutes" value={form.duration_minutes}
                  onChange={handleChange} placeholder="npr. 60 (minuta)" min="0" step="5" />
                {form.duration_minutes !== '' && !isNaN(form.duration_minutes) && (
                  <div className="form-help">≈ {formatDuration(parseInt(form.duration_minutes, 10))}</div>
                )}
              </div>
            </>
          )}

          {config.mode === 'single' && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Datum</label>
                  <input className="form-input" type="date" name="date" value={form.date} onChange={handleChange}
                    min={tripStart} max={tripEnd} />
                </div>
                <div className="form-group">
                  <label className="form-label">Vrijeme</label>
                  <input className="form-input" type="time" name="time" value={form.time} onChange={handleChange} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Predviđeno trajanje (opcionalno)</label>
                <input className="form-input" type="number" name="duration_minutes" value={form.duration_minutes}
                  onChange={handleChange} placeholder="npr. 180 (minuta)" min="0" step="5" />
                {form.duration_minutes !== '' && !isNaN(form.duration_minutes) && (
                  <div className="form-help">≈ {formatDuration(parseInt(form.duration_minutes, 10))}</div>
                )}
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">Lokacija</label>
            <input className="form-input" name="location" value={form.location} onChange={handleChange}
              placeholder={form.category === 'smještaj' ? 'npr. Via del Corso 12, Rim' : 'npr. centar grada'} />
          </div>

          <div className="form-group">
            <label className="form-label">Opis / napomena</label>
            <input className="form-input" name="description" value={form.description} onChange={handleChange} placeholder="Dodatne informacije..." />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Odustani</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? '⏳ Spremanje...' : 'Spremi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
