import React, { useState } from 'react';

export default function ConfirmModal({
  title,
  message,
  icon = '⚠️',
  confirmLabel = 'Potvrdi',
  cancelLabel = 'Odustani',
  danger = true,
  onClose,
  onConfirm
}) {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal modal-sm ${danger ? 'modal-danger' : ''}`}>
        <div className="modal-header">
          <h2 className="modal-title">{icon} {title}</h2>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className={danger ? 'confirm-delete-warning' : 'confirm-info-box'}>
          {message}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>{cancelLabel}</button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            disabled={loading}
            onClick={handleConfirm}
          >
            {loading ? '⏳ ...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
