import React, { useState, useEffect } from 'react';
import { budgetsAPI } from '../../utils/api';

const CATEGORIES = [
  { key: 'smještaj', label: 'Smještaj', icon: '🏨', bg: '#E1F5EE', color: '#0F6E56' },
  { key: 'prijevoz', label: 'Prijevoz', icon: '🚗', bg: '#E6F1FB', color: '#185FA5' },
  { key: 'hrana', label: 'Hrana', icon: '🍽️', bg: '#FBEAF0', color: '#993556' },
  { key: 'atrakcija', label: 'Atrakcije', icon: '🎭', bg: '#EEEDFE', color: '#534AB7' },
  { key: 'kupovina', label: 'Kupovina', icon: '🛍️', bg: '#FAEEDA', color: '#854F0B' },
  { key: 'ostalo', label: 'Ostalo', icon: '📌', bg: '#F1EFE8', color: '#5F5E5A' }
];

const toNum = (v) => parseFloat(v || 0);

export default function CategoryBudgets({ tripId, activities, tripBudget }) {
  const [budgets, setBudgets] = useState({});
  const [editing, setEditing] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await budgetsAPI.getByTrip(tripId);
        const map = {};
        res.data.forEach(b => { map[b.category] = toNum(b.budget_amount); });
        setBudgets(map);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [tripId]);

  // Potrošeno po kategoriji
  const spentByCategory = {};
  CATEGORIES.forEach(c => { spentByCategory[c.key] = 0; });
  activities.forEach(a => {
    spentByCategory[a.category] = (spentByCategory[a.category] || 0) + toNum(a.price);
  });

  const handleSave = async (category) => {
    const value = editing[category];
    try {
      await budgetsAPI.set(tripId, category, value);
      setBudgets({ ...budgets, [category]: toNum(value) });
      const next = { ...editing };
      delete next[category];
      setEditing(next);
    } catch (err) {
      alert('Greška: ' + (err.response?.data?.message || err.message));
    }
  };

  if (loading) return null;

  const totalBudgetNum = toNum(tripBudget);
  const allocatedTotal = CATEGORIES.reduce((sum, c) => sum + toNum(budgets[c.key]), 0);
  const unallocated = totalBudgetNum - allocatedTotal;

  return (
    <div className="budgets-section">
      <div className="budgets-title">💰 Sub-budgeti po kategoriji</div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 14 }}>
        Postavite koliko želite potrošiti po kategoriji. Vrijednosti se odbijaju kako dodajete aktivnosti.
      </div>

      {totalBudgetNum > 0 && (
        <div className="budget-allocation-summary">
          <div className="budget-allocation-item">
            <div className="budget-allocation-label">Ukupni zadani budžet</div>
            <div className="budget-allocation-value">€{totalBudgetNum.toFixed(0)}</div>
          </div>
          <div className="budget-allocation-divider" />
          <div className="budget-allocation-item">
            <div className="budget-allocation-label">Raspoređeno po kategorijama</div>
            <div className="budget-allocation-value">€{allocatedTotal.toFixed(0)}</div>
          </div>
          <div className="budget-allocation-divider" />
          <div className="budget-allocation-item">
            <div className="budget-allocation-label">Preostalo za raspodjelu</div>
            <div className={`budget-allocation-value ${unallocated < 0 ? 'negative' : 'positive'}`}>
              €{unallocated.toFixed(0)}
            </div>
          </div>
        </div>
      )}

      {CATEGORIES.map(c => {
        const spent = toNum(spentByCategory[c.key]);
        const budget = toNum(budgets[c.key]);
        const isEditing = editing[c.key] !== undefined;
        const pct = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
        const over = budget > 0 && spent > budget;
        const warning = budget > 0 && spent / budget > 0.8 && !over;

        return (
          <div key={c.key} className="budget-row">
            <div className="budget-cat-label">
              <div className="budget-cat-icon" style={{ background: c.bg, color: c.color }}>{c.icon}</div>
              {c.label}
            </div>

            <div className="budget-progress">
              <div className="budget-progress-labels">
                <span>Potrošeno €{spent.toFixed(0)}</span>
                <span style={{ color: over ? 'var(--danger)' : 'var(--text-muted)' }}>
                  {budget > 0 ? `od €${budget.toFixed(0)} (${pct.toFixed(0)}%)` : 'bez budgeta'}
                </span>
              </div>
              <div className="budget-progress-bar">
                <div
                  className={`budget-progress-fill ${over ? 'over' : warning ? 'warning' : ''}`}
                  style={{ width: budget > 0 ? `${pct}%` : '0%' }}
                />
              </div>
            </div>

            {isEditing ? (
              <div style={{ display: 'flex', gap: 4 }}>
                <div className="budget-input-wrap" style={{ flex: 1 }}>
                  <input
                    className="budget-input"
                    type="number"
                    min="0"
                    step="1"
                    value={editing[c.key]}
                    onChange={e => setEditing({ ...editing, [c.key]: e.target.value })}
                    autoFocus
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleSave(c.key);
                      if (e.key === 'Escape') {
                        const next = { ...editing };
                        delete next[c.key];
                        setEditing(next);
                      }
                    }}
                  />
                </div>
                <button className="btn-icon" onClick={() => handleSave(c.key)} title="Spremi">✓</button>
              </div>
            ) : (
              <button
                className="btn btn-sm btn-outline"
                onClick={() => setEditing({ ...editing, [c.key]: budget })}
                style={{ justifyContent: 'center' }}
              >
                {budget > 0 ? `€${budget.toFixed(0)} ✏️` : '+ Postavi'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
