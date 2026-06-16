const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/activities?tripId=...
router.get('/', async (req, res) => {
  try {
    const { tripId } = req.query;
    let query = 'SELECT * FROM activities WHERE user_id = ?';
    const params = [req.user.id];
    if (tripId) { query += ' AND trip_id = ?'; params.push(tripId); }
    query += ' ORDER BY date ASC, time ASC';
    const [activities] = await pool.execute(query, params);
    res.json(activities);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/activities
router.post('/', async (req, res) => {
  try {
    const { trip_id, name, description, category, price, date, end_date, time, end_time, duration_minutes, location } = req.body;
    if (!trip_id || !name) return res.status(400).json({ message: 'trip_id i naziv su obavezni' });

    const [trips] = await pool.execute('SELECT id FROM trips WHERE id = ? AND user_id = ?', [trip_id, req.user.id]);
    if (!trips.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    const [result] = await pool.execute(
      'INSERT INTO activities (trip_id, user_id, name, description, category, price, date, end_date, time, end_time, duration_minutes, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [trip_id, req.user.id, name, description || '', category || 'ostalo', price || 0, date || null, end_date || null, time || '', end_time || '', duration_minutes || null, location || '']
    );

    const [rows] = await pool.execute('SELECT * FROM activities WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/activities/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, description, category, price, date, end_date, time, end_time, duration_minutes, location } = req.body;
    const [result] = await pool.execute(
      'UPDATE activities SET name=?, description=?, category=?, price=?, date=?, end_date=?, time=?, end_time=?, duration_minutes=?, location=? WHERE id=? AND user_id=?',
      [name, description || '', category || 'ostalo', price || 0, date || null, end_date || null, time || '', end_time || '', duration_minutes || null, location || '', req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Aktivnost nije pronađena' });
    const [rows] = await pool.execute('SELECT * FROM activities WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/activities/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute(
      'DELETE FROM activities WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );
    if (!result.affectedRows) return res.status(404).json({ message: 'Aktivnost nije pronađena' });
    res.json({ message: 'Aktivnost obrisana' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
