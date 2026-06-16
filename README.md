# ✈️ TravelPlan – MySQL verzija (XAMPP)

## 🚀 Pokretanje projekta

### Preduvjeti
- **Node.js** (v18+)
- **XAMPP** s pokrenutim MySQL

---

### 1. Pripremi bazu u phpMyAdmin

1. Otvori http://localhost/phpmyadmin
2. Klikni **Nova** (lijevi izbornik)
3. Upiši naziv baze: `travel_planner`
4. Klikni **Kreiraj**

To je sve — tablice se kreiraju automatski pri pokretanju backenda!

---

### 2. Backend postavljanje

```bash
cd backend
npm install
copy .env.example .env
```

Otvori `.env` — ako XAMPP MySQL nema lozinku (zadano), ne trebaš ništa mijenjati:
```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=travel_planner
JWT_SECRET=travel_planner_secret_key_2024
JWT_EXPIRES_IN=7d
```

Pokreni backend:
```bash
npm run dev
```

Trebao bi vidjeti:
```
Server pokrenut na portu 5000
MySQL spojen!
Tablice su spremne.
```

---

### 3. Frontend postavljanje

```bash
cd frontend
npm install
npm start
```

Otvori http://localhost:3000

---

## 📁 Struktura projekta

```
travel-planner/
├── backend/
│   ├── config/db.js         # MySQL konekcija + kreiranje tablica
│   ├── middleware/auth.js   # JWT middleware
│   ├── routes/
│   │   ├── auth.js          # register, login, me
│   │   ├── trips.js         # CRUD putovanja
│   │   └── activities.js    # CRUD aktivnosti
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/                # React app (nepromijenjen)
```

---

## 🗄️ Baza podataka

Tablice se automatski kreiraju:
- `users` – korisnici
- `trips` – putovanja
- `activities` – aktivnosti po putovanju
