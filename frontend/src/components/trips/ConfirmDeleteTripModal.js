import React, { useState } from 'react';

export default function ConfirmDeleteTripModal({ trip, onClose, onConfirm }) {
  const [input, setInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const matches = input.trim() === trip.name;

  const handleConfirm = async () => {
    if (!matches || deleting) return;
    setDeleting(true);
    try {
      await onConfirm();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-danger">
        <div className="modal-header">
          <h2 className="modal-title">🗑️ Obriši putovanje</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="confirm-delete-warning">
          ⚠️ Ova radnja je <strong>nepovratna</strong>. Brisanjem putovanja <strong>„{trip.name}”</strong> trajno
          ćeš izgubiti sve njegove aktivnosti, troškove, checklistu i postavljene budžete.
        </div>

        <div className="form-group">
          <label className="form-label">
            Za potvrdu upiši naziv putovanja: <strong>{trip.name}</strong>
          </label>
          <input
            className="form-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={trip.name}
            autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter' && matches) handleConfirm(); }}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>Odustani</button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={!matches || deleting}
            onClick={handleConfirm}
          >
            {deleting ? '⏳ Brisanje...' : '🗑️ Obriši zauvijek'}
          </button>
        </div>
      </div>
    </div>
  );
}
