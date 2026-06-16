const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/budgets/:tripId — vraća sve sub-budgete za putovanje
router.get('/:tripId', async (req, res) => {
  try {
    // Provjeri vlasništvo
    const [trips] = await pool.execute(
      'SELECT id FROM trips WHERE id = ? AND user_id = ?',
      [req.params.tripId, req.user.id]
    );
    if (!trips.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    const [rows] = await pool.execute(
      'SELECT * FROM category_budgets WHERE trip_id = ?',
      [req.params.tripId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/budgets/:tripId — upsert (insert ili update) budgeta za kategoriju
router.put('/:tripId', async (req, res) => {
  try {
    const { category, budget_amount } = req.body;
    if (!category) return res.status(400).json({ message: 'category je obavezan' });

    const [trips] = await pool.execute(
      'SELECT id FROM trips WHERE id = ? AND user_id = ?',
      [req.params.tripId, req.user.id]
    );
    if (!trips.length) return res.status(404).json({ message: 'Putovanje nije pronađeno' });

    await pool.execute(
      `INSERT INTO category_budgets (trip_id, category, budget_amount)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE budget_amount = VALUES(budget_amount)`,
      [req.params.tripId, category, parseFloat(budget_amount) || 0]
    );

    const [rows] = await pool.execute(
      'SELECT * FROM category_budgets WHERE trip_id = ? AND category = ?',
      [req.params.tripId, category]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
