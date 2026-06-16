const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { initDB } = require('./config/db');

dotenv.config();
initDB();

const app = express();

// FRONTEND_URL se postavlja na Renderu (npr. https://travel-planner-frontend.onrender.com).
// Lokalno (bez env varijable) i dalje radi na localhost:3000.
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(',').map((o) => o.trim())
  : ['http://localhost:3000'];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Nije dozvoljeno CORS pravilima: ' + origin));
    }
  },
  credentials: true
}));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/activities', require('./routes/activities'));
app.use('/api/destinations', require('./routes/destinations'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/checklists', require('./routes/checklists'));
app.use('/api/stats', require('./routes/stats'));

app.get('/', (req, res) => res.json({ message: 'Travel Planner API radi!' }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Greška na serveru', error: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server pokrenut na portu ${PORT}`));
