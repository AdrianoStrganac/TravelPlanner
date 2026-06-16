const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { protect } = require('../middleware/auth');

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'Sva polja su obavezna' });
    if (password.length < 6) return res.status(400).json({ message: 'Lozinka mora imati najmanje 6 znakova' });
    if (!phone || !phone.trim()) return res.status(400).json({ message: 'Broj telefona je obavezan' });
    if (!address || !address.trim()) return res.status(400).json({ message: 'Adresa je obavezna' });

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length) return res.status(400).json({ message: 'Email već postoji' });

    const hashed = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password, phone, address) VALUES (?, ?, ?, ?, ?)',
      [name, email, hashed, phone.trim(), address.trim()]
    );

    const token = signToken(result.insertId);
    res.status(201).json({ token, user: { id: result.insertId, name, email, phone: phone.trim(), address: address.trim() } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(401).json({ message: 'Pogrešan email ili lozinka' });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Pogrešan email ili lozinka' });

    const token = signToken(user.id);
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/me — uređivanje podataka računa
router.put('/me', protect, async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Ime je obavezno' });
    if (!email || !email.trim()) return res.status(400).json({ message: 'Email je obavezan' });
    if (!phone || !phone.trim()) return res.status(400).json({ message: 'Broj telefona je obavezan' });
    if (!address || !address.trim()) return res.status(400).json({ message: 'Adresa je obavezna' });

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email.trim(), req.user.id]);
    if (existing.length) return res.status(400).json({ message: 'Email već koristi drugi korisnik' });

    await pool.execute(
      'UPDATE users SET name=?, email=?, phone=?, address=? WHERE id=?',
      [name.trim(), email.trim(), phone.trim(), address.trim(), req.user.id]
    );

    const [rows] = await pool.execute('SELECT id, name, email, phone, address FROM users WHERE id = ?', [req.user.id]);
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/auth/password — promjena lozinke
router.put('/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Sva polja su obavezna' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'Nova lozinka mora imati najmanje 6 znakova' });

    const [rows] = await pool.execute('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length) return res.status(404).json({ message: 'Korisnik nije pronađen' });

    const valid = await bcrypt.compare(currentPassword, rows[0].password);
    if (!valid) return res.status(401).json({ message: 'Trenutna lozinka nije točna' });

    const hashed = await bcrypt.hash(newPassword, 12);
    await pool.execute('UPDATE users SET password=? WHERE id=?', [hashed, req.user.id]);
    res.json({ message: 'Lozinka uspješno promijenjena' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
