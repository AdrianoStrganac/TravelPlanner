const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/checklists?tripId=...
router.get('/', async (req, res) => {
  try {
    const { tripId } = req.query;
    if (!tripId) return res.status(400).json({ message: 'tripId je obavezan' });

    const [trip] = await pool.execute('SELECT id FROM trips WHERE id = ? AND user_id = ?', [tripId, req.user.id]);
    if (!trip.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    const [items] = await pool.execute(
      'SELECT * FROM checklists WHERE trip_id = ? AND user_id = ? ORDER BY sort_order ASC, id ASC',
      [tripId, req.user.id]
    );
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/checklists
router.post('/', async (req, res) => {
  try {
    const { trip_id, name, checked, category } = req.body;
    if (!trip_id || !name) return res.status(400).json({ message: 'trip_id i naziv su obavezni' });

    const [trip] = await pool.execute('SELECT id FROM trips WHERE id = ? AND user_id = ?', [trip_id, req.user.id]);
    if (!trip.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    const [[{ maxOrder }]] = await pool.query(
      'SELECT COALESCE(MAX(sort_order), -1) as maxOrder FROM checklists WHERE trip_id = ?',
      [trip_id]
    );

    const [result] = await pool.execute(
      'INSERT INTO checklists (trip_id, user_id, name, checked, category, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
      [trip_id, req.user.id, name.trim(), checked ? 1 : 0, category || 'ostalo', maxOrder + 1]
    );

    const [rows] = await pool.execute('SELECT * FROM checklists WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/checklists/reorder  { items: [{ id, sort_order }, ...] }
router.put('/reorder', async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ message: 'items mora biti niz' });

    for (const it of items) {
      await pool.execute(
        'UPDATE checklists SET sort_order = ? WHERE id = ? AND user_id = ?',
        [it.sort_order, it.id, req.user.id]
      );
    }
    res.json({ message: 'Redoslijed ažuriran' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/checklists/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, checked, category } = req.body;
    const [result] = await pool.execute(
      'UPDATE checklists SET name = ?, checked = ?, category = ? WHERE id = ? AND user_id = ?',
      [name?.trim() || '', checked ? 1 : 0, category || 'ostalo', req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Checklist stavka nije pronađena' });

    const [rows] = await pool.execute('SELECT * FROM checklists WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/checklists/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM checklists WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Checklist stavka nije pronađena' });
    res.json({ message: 'Stavka izbrisana' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
