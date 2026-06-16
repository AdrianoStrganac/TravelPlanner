const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/trips
router.get('/', async (req, res) => {
  try {
    const [trips] = await pool.execute(
      `SELECT t.*, d.image as dest_image, d.country as dest_country,
        COALESCE(SUM(a.price), 0) as totalCost,
        COUNT(a.id) as activityCount
       FROM trips t
       LEFT JOIN destinations d ON d.id = t.destination_id
       LEFT JOIN activities a ON a.trip_id = t.id
       WHERE t.user_id = ?
       GROUP BY t.id
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );
    res.json(trips);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/trips
router.post('/', async (req, res) => {
  try {
    const { name, destination, destination_id, description, start_date, end_date, budget, color } = req.body;
    if (!name || !start_date || !end_date) return res.status(400).json({ message: 'Naziv i datumi su obavezni' });

    const [result] = await pool.execute(
      'INSERT INTO trips (user_id, name, destination, destination_id, description, start_date, end_date, budget, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, name, destination || '', destination_id || null, description || '', start_date, end_date, budget || 0, color || '#1D9E75']
    );

    const [rows] = await pool.execute(
      `SELECT t.*, d.image as dest_image, d.country as dest_country FROM trips t
       LEFT JOIN destinations d ON d.id = t.destination_id WHERE t.id = ?`,
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET /api/trips/:id
router.get('/:id', async (req, res) => {
  try {
    const [trips] = await pool.execute(
      `SELECT t.*, d.image as dest_image, d.country as dest_country,
        d.avg_temp, d.currency, d.language, d.timezone, d.description as dest_description
       FROM trips t
       LEFT JOIN destinations d ON d.id = t.destination_id
       WHERE t.id = ? AND t.user_id = ?`,
      [req.params.id, req.user.id]
    );
    if (!trips.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    const [activities] = await pool.execute(
      'SELECT * FROM activities WHERE trip_id = ? ORDER BY date ASC, time ASC',
      [req.params.id]
    );

    const totalCost = activities.reduce((s, a) => s + parseFloat(a.price), 0);
    res.json({ ...trips[0], activities, totalCost });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/trips/:id
router.put('/:id', async (req, res) => {
  try {
    const { name, destination, destination_id, description, start_date, end_date, budget, color } = req.body;
    await pool.execute(
      'UPDATE trips SET name=?, destination=?, destination_id=?, description=?, start_date=?, end_date=?, budget=?, color=? WHERE id=? AND user_id=?',
      [name, destination || '', destination_id || null, description || '', start_date, end_date, budget || 0, color || '#1D9E75', req.params.id, req.user.id]
    );
    const [rows] = await pool.execute(
      `SELECT t.*, d.image as dest_image, d.country as dest_country FROM trips t
       LEFT JOIN destinations d ON d.id = t.destination_id WHERE t.id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/trips/:id
router.delete('/:id', async (req, res) => {
  try {
    const [result] = await pool.execute('DELETE FROM trips WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!result.affectedRows) return res.status(404).json({ message: 'Putovanje nije pronađeno' });
    res.json({ message: 'Putovanje obrisano' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
