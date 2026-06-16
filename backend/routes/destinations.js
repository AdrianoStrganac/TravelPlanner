const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/destinations — sa zastavicom je li favorit za trenutnog korisnika
router.get('/', async (req, res) => {
  try {
    const { search, continent } = req.query;
    let query = `
      SELECT d.*, IF(f.id IS NULL, 0, 1) AS is_favorite
      FROM destinations d
      LEFT JOIN favorites f ON f.destination_id = d.id AND f.user_id = ?
    `;
    const params = [req.user.id];
    const conditions = [];
    if (search) { conditions.push('(d.name LIKE ? OR d.country LIKE ?)'); params.push(`%${search}%`, `%${search}%`); }
    if (continent) { conditions.push('d.continent = ?'); params.push(continent); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY is_favorite DESC, d.name ASC';
    const [rows] = await pool.execute(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/destinations/:id
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT d.*, IF(f.id IS NULL, 0, 1) AS is_favorite
       FROM destinations d
       LEFT JOIN favorites f ON f.destination_id = d.id AND f.user_id = ?
       WHERE d.id = ?`,
      [req.user.id, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Destinacija nije pronađena' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/destinations/:id/favorite — toggle favorit
router.post('/:id/favorite', async (req, res) => {
  try {
    const [existing] = await pool.execute(
      'SELECT id FROM favorites WHERE user_id = ? AND destination_id = ?',
      [req.user.id, req.params.id]
    );
    if (existing.length) {
      await pool.execute('DELETE FROM favorites WHERE id = ?', [existing[0].id]);
      res.json({ is_favorite: false });
    } else {
      await pool.execute(
        'INSERT INTO favorites (user_id, destination_id) VALUES (?, ?)',
        [req.user.id, req.params.id]
      );
      res.json({ is_favorite: true });
    }
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;