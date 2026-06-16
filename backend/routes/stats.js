const express = require('express');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// GET /api/stats — sve statistike za trenutnog korisnika
router.get('/', async (req, res) => {
  try {
    const uid = req.user.id;

    // Ukupno potrošeno + broj putovanja + broj aktivnosti
    const [[totals]] = await pool.execute(
      `SELECT
        COUNT(DISTINCT t.id) AS trip_count,
        COUNT(a.id) AS activity_count,
        COALESCE(SUM(a.price), 0) AS total_spent
       FROM trips t
       LEFT JOIN activities a ON a.trip_id = t.id
       WHERE t.user_id = ?`,
      [uid]
    );

    // Najskuplja destinacija
    const [topDest] = await pool.execute(
      `SELECT t.name, t.destination, d.image,
        COALESCE(SUM(a.price), 0) AS total
       FROM trips t
       LEFT JOIN activities a ON a.trip_id = t.id
       LEFT JOIN destinations d ON d.id = t.destination_id
       WHERE t.user_id = ?
       GROUP BY t.id
       ORDER BY total DESC LIMIT 1`,
      [uid]
    );

    // Troškovi po kategoriji
    const [byCategory] = await pool.execute(
      `SELECT a.category, COUNT(*) AS count, COALESCE(SUM(a.price), 0) AS total
       FROM activities a
       JOIN trips t ON t.id = a.trip_id
       WHERE t.user_id = ?
       GROUP BY a.category
       ORDER BY total DESC`,
      [uid]
    );

    // Broj putovanja po godini
    const [byYear] = await pool.execute(
      `SELECT YEAR(start_date) AS year, COUNT(*) AS count,
        COALESCE(SUM((SELECT SUM(price) FROM activities WHERE trip_id = t.id)), 0) AS spent
       FROM trips t
       WHERE user_id = ?
       GROUP BY YEAR(start_date)
       ORDER BY year ASC`,
      [uid]
    );

    // Top 5 destinacija po broju putovanja
    const [topDestinations] = await pool.execute(
      `SELECT t.destination, COUNT(*) AS visit_count
       FROM trips t
       WHERE t.user_id = ? AND t.destination IS NOT NULL AND t.destination != ''
       GROUP BY t.destination
       ORDER BY visit_count DESC LIMIT 5`,
      [uid]
    );

    // Budžet vs stvarna potrošnja po putovanju
    const [budgetVsSpent] = await pool.execute(
      `SELECT t.id, t.name, t.budget,
        COALESCE(SUM(a.price), 0) AS spent
       FROM trips t
       LEFT JOIN activities a ON a.trip_id = t.id
       WHERE t.user_id = ?
       GROUP BY t.id
       ORDER BY t.start_date DESC`,
      [uid]
    );

    // Budžet po kategoriji (zbrojen preko svih putovanja) vs stvarna potrošnja po kategoriji
    const [categoryBudgets] = await pool.execute(
      `SELECT cb.category, COALESCE(SUM(cb.budget_amount), 0) AS budget
       FROM category_budgets cb
       JOIN trips t ON t.id = cb.trip_id
       WHERE t.user_id = ?
       GROUP BY cb.category`,
      [uid]
    );

    res.json({
      totals,
      topDest: topDest[0] || null,
      byCategory,
      byYear,
      topDestinations,
      budgetVsSpent,
      categoryBudgets
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;