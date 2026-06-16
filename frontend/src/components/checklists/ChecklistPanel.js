import React, { useState, useEffect, useMemo, useRef } from 'react';
import { checklistsAPI } from '../../utils/api';

// Kategorije stavki popisa
const CATEGORIES = [
  { key: 'dokumenti', label: 'Dokumenti', icon: '🪪' },
  { key: 'odjeca', label: 'Odjeća', icon: '👕' },
  { key: 'elektronika', label: 'Elektronika', icon: '🔌' },
  { key: 'higijena', label: 'Higijena', icon: '🧴' },
  { key: 'ostalo', label: 'Ostalo', icon: '📌' }
];

// Bazni predlošci po kategoriji (uvijek korisni)
const BASE_TEMPLATE = [
  { name: 'Putovnica / osobna iskaznica', category: 'dokumenti' },
  { name: 'Karte / rezervacije', category: 'dokumenti' },
  { name: 'Putno osiguranje', category: 'dokumenti' },
  { name: 'Kreditna/debitna kartica', category: 'dokumenti' },
  { name: 'Odjeća za svaki dan', category: 'odjeca' },
  { name: 'Donje rublje i čarape', category: 'odjeca' },
  { name: 'Punjač za telefon', category: 'elektronika' },
  { name: 'Putni adapter', category: 'elektronika' },
  { name: 'Power bank', category: 'elektronika' },
  { name: 'Lijekovi / prva pomoć', category: 'higijena' },
  { name: 'Četkica i pasta za zube', category: 'higijena' }
];

// Generira pametne dodatne stavke na temelju trajanja putovanja i sezone
function buildSmartTemplate(trip) {
  const items = [...BASE_TEMPLATE];

  if (!trip || !trip.start_date) return items;

  const start = new Date(trip.start_date);
  const end = trip.end_date ? new Date(trip.end_date) : start;
  const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
  const month = start.getMonth(); // 0 = siječanj

  if (days >= 5) {
    items.push({ name: 'Veća torba / dodatni kovčeg', category: 'odjeca' });
    items.push({ name: 'Torba za prljavu odjeću', category: 'odjeca' });
  }

  // Zima: prosinac, siječanj, veljača
  if ([11, 0, 1].includes(month)) {
    items.push({ name: 'Zimska jakna', category: 'odjeca' });
    items.push({ name: 'Kapa i rukavice', category: 'odjeca' });
    items.push({ name: 'Termo donje rublje', category: 'odjeca' });
  }

  // Ljeto: lipanj, srpanj, kolovoz
  if ([5, 6, 7].includes(month)) {
    items.push({ name: 'Kupaći kostim', category: 'odjeca' });
    items.push({ name: 'Krema za sunčanje', category: 'higijena' });
    items.push({ name: 'Sunčane naočale', category: 'odjeca' });
    items.push({ name: 'Sandale / japanke', category: 'odjeca' });
  }

  // Proljeće/jesen: kišobran kao dodatna opcija
  if ([2, 3, 4, 8, 9, 10].includes(month)) {
    items.push({ name: 'Kišobran / kabanica', category: 'odjeca' });
  }

  if (trip.destination) {
    items.push({ name: `Vodič / korisne fraze za ${trip.destination}`, category: 'dokumenti' });
  }

  return items;
}

export default function ChecklistPanel({ tripId, trip }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newItem, setNewItem] = useState('');
  const [newCategory, setNewCategory] = useState('ostalo');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [saving, setSaving] = useState(false);
  const dragItemId = useRef(null);

  const fetchItems = async () => {
    try {
      const res = await checklistsAPI.getByTrip(tripId);
      setItems(res.data);
    } catch (err) {
      console.error(err);
      setError('Greška pri učitavanju popisa');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [tripId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    setSaving(true);
    try {
      const res = await checklistsAPI.create({ trip_id: tripId, name: newItem, checked: false, category: newCategory });
      setItems((prev) => [...prev, res.data]);
      setNewItem('');
    } catch (err) {
      setError('Greška pri dodavanju stavke');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item) => {
    try {
      await checklistsAPI.update(item.id, { name: item.name, checked: !item.checked, category: item.category });
      setItems((prev) => prev.map((it) => it.id === item.id ? { ...it, checked: !it.checked } : it));
    } catch (err) {
      console.error(err);
      setError('Greška pri ažuriranju stavke');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Obrisati stavku iz popisa?')) return;
    try {
      await checklistsAPI.delete(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
    } catch (err) {
      console.error(err);
      setError('Greška pri brisanju stavke');
    }
  };

  const startEditing = (item) => {
    setEditingId(item.id);
    setEditingName(item.name);
  };

  const saveEdit = async (item) => {
    if (!editingName.trim()) return;
    setSaving(true);
    try {
      const res = await checklistsAPI.update(item.id, { name: editingName, checked: item.checked, category: item.category });
      setItems((prev) => prev.map((it) => it.id === item.id ? res.data : it));
      setEditingId(null);
      setEditingName('');
    } catch (err) {
      console.error(err);
      setError('Greška pri spremanju promjena');
    } finally {
      setSaving(false);
    }
  };

  const changeCategory = async (item, category) => {
    try {
      const res = await checklistsAPI.update(item.id, { name: item.name, checked: item.checked, category });
      setItems((prev) => prev.map((it) => it.id === item.id ? res.data : it));
    } catch (err) {
      console.error(err);
      setError('Greška pri promjeni kategorije');
    }
  };

  const addSuggestedItems = async () => {
    setSaving(true);
    try {
      const template = buildSmartTemplate(trip);
      const created = [];
      for (const tpl of template) {
        const res = await checklistsAPI.create({ trip_id: tripId, name: tpl.name, checked: false, category: tpl.category });
        created.push(res.data);
      }
      setItems((prev) => [...prev, ...created]);
    } catch (err) {
      console.error(err);
      setError('Greška pri dodavanju predložaka');
    } finally {
      setSaving(false);
    }
  };

  // --- Drag & drop reorder ---
  const handleDragStart = (id) => { dragItemId.current = id; };

  const handleDragOver = (e) => e.preventDefault();

  const handleDrop = async (targetId) => {
    const sourceId = dragItemId.current;
    dragItemId.current = null;
    if (!sourceId || sourceId === targetId) return;

    const ordered = [...items];
    const sourceIdx = ordered.findIndex((it) => it.id === sourceId);
    const targetIdx = ordered.findIndex((it) => it.id === targetId);
    if (sourceIdx === -1 || targetIdx === -1) return;

    const [moved] = ordered.splice(sourceIdx, 1);
    ordered.splice(targetIdx, 0, moved);

    setItems(ordered);

    try {
      const payload = ordered.map((it, idx) => ({ id: it.id, sort_order: idx }));
      await checklistsAPI.reorder(payload);
    } catch (err) {
      console.error(err);
      setError('Greška pri spremanju redoslijeda');
    }
  };

  const progress = useMemo(() => {
    const total = items.length;
    const done = items.filter((it) => it.checked).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    return { total, done, pct };
  }, [items]);

  const groupedItems = useMemo(() => {
    const groups = {};
    CATEGORIES.forEach((c) => { groups[c.key] = []; });
    items.forEach((it) => {
      const key = groups[it.category] ? it.category : 'ostalo';
      groups[key].push(it);
    });
    return groups;
  }, [items]);

  if (loading) {
    return <div className="loading-screen">Učitavanje popisa...</div>;
  }

  return (
    <div className="checklist-panel">
      <div className="checklist-header">
        <div>
          <div className="checklist-title">Pripremni popis</div>
          <div className="checklist-subtitle">Označi stvari koje si spremio za putovanje.</div>
        </div>
        <button className="btn btn-outline" onClick={addSuggestedItems} disabled={saving || items.length > 0}>
          Dodaj predloške
        </button>
      </div>

      {items.length > 0 && (
        <div className="checklist-progress">
          <div className="checklist-progress-bar">
            <div className="checklist-progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
          <div className="checklist-progress-label">
            {progress.done} od {progress.total} spremno ({progress.pct}%)
          </div>
        </div>
      )}

      {error && <div className="form-error">⚠️ {error}</div>}

      <form className="checklist-add-form" onSubmit={handleAdd}>
        <input
          className="form-input"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Dodaj novu stavku, npr. Putovnica"
        />
        <select className="form-input checklist-category-select" value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
          ))}
        </select>
        <button className="btn btn-primary" type="submit" disabled={!newItem.trim() || saving}>
          + Dodaj
        </button>
      </form>

      {items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🧳</div>
          <h3>Nema stavki</h3>
          <p>Dodaj prvu stavku u popis ili koristi predloške.</p>
        </div>
      ) : (
        <div className="checklist-groups">
          {CATEGORIES.map((cat) => {
            const catItems = groupedItems[cat.key];
            if (!catItems || catItems.length === 0) return null;
            const catDone = catItems.filter((it) => it.checked).length;
            return (
              <div key={cat.key} className="checklist-group">
                <div className="checklist-group-header">
                  <span>{cat.icon} {cat.label}</span>
                  <span className="checklist-group-count">{catDone}/{catItems.length}</span>
                </div>
                <div className="checklist-items">
                  {catItems.map((item) => (
                    <div
                      key={item.id}
                      className={`checklist-item ${item.checked ? 'checked' : ''}`}
                      draggable
                      onDragStart={() => handleDragStart(item.id)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(item.id)}
                    >
                      <span className="checklist-drag-handle" title="Povuci za promjenu redoslijeda">⠿</span>
                      <label className="checklist-item-main">
                        <input type="checkbox" checked={!!item.checked} onChange={() => handleToggle(item)} />
                        {editingId === item.id ? (
                          <input
                            className="form-input checklist-edit-input"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onBlur={() => saveEdit(item)}
                            onKeyDown={(e) => e.key === 'Enter' && saveEdit(item)}
                            autoFocus
                          />
                        ) : (
                          <span>{item.name}</span>
                        )}
                      </label>
                      <select
                        className="checklist-category-mini-select"
                        value={item.category || 'ostalo'}
                        onChange={(e) => changeCategory(item, e.target.value)}
                        title="Promijeni kategoriju"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.key} value={c.key}>{c.icon} {c.label}</option>
                        ))}
                      </select>
                      <div className="checklist-actions">
                        <button type="button" className="btn-icon" onClick={() => editingId === item.id ? saveEdit(item) : startEditing(item)} title="Uredi">
                          {editingId === item.id ? '💾' : '✏️'}
                        </button>
                        <button type="button" className="btn-icon" onClick={() => handleDelete(item.id)} title="Obriši">🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
