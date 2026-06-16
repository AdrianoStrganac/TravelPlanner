# ✈️ TravelPlan

Full-stack aplikacija za planiranje putovanja — React (frontend) + Express/MySQL (backend).

## 🌐 Live demo

- Frontend: https://travelplanner-1-vlzs.onrender.com
- Backend API: https://travelplanner-rzwu.onrender.com

> Napomena: backend je hostan na Render free planu, koji "uspavljuje" servis nakon ~15 min neaktivnosti. Prvi request nakon dužeg mirovanja može potrajati 30–60 sekundi dok se servis ponovno digne — aplikacija to prikazuje porukom "Molimo pričekajte da dohvatimo potrebne podatke...".

---

## 🚀 Lokalno pokretanje (XAMPP)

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
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=travel_planner
DB_SSL=false
JWT_SECRET=travel_planner_secret_key_2024
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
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

(Lokalno frontend automatski koristi CRA proxy na `/api` → `http://localhost:5000`, definiran u `frontend/package.json`.)

---

## ☁️ Cloud deployment (Aiven + Render)

Aplikacija je deployana na:
- **Baza**: [Aiven](https://aiven.io) — MySQL servis (SSL obavezan)
- **Backend**: [Render](https://render.com) — Web Service
- **Frontend**: [Render](https://render.com) — Static Site

### Backend env varijable (Render)
```
DB_HOST=<aiven-host>
DB_PORT=<aiven-port>
DB_USER=<aiven-user>
DB_PASSWORD=<aiven-password>
DB_NAME=defaultdb
DB_SSL=true
DB_CA_CERT=<sadržaj Aiven CA certifikata (ca.pem), uključujući BEGIN/END linije>
JWT_SECRET=<tajni string>
JWT_EXPIRES_IN=7d
FRONTEND_URL=<URL frontend Static Site servisa>
```

### Frontend env varijable (Render)
```
REACT_APP_API_URL=<URL backend Web Service servisa>/api
```

### Frontend rewrite pravilo (React Router SPA)
Na Render Static Site servisu, pod **Redirects/Rewrites**, dodaj pravilo:
- Source: `/*`
- Destination: `/index.html`
- Action: **Rewrite**

(inače će osvježavanje na ruti poput `/trips/5` vratiti 404 jer server ne zna za client-side rute)

---

## 📁 Struktura projekta

```
travel-planner/
├── backend/
│   ├── config/db.js         # MySQL konekcija + kreiranje tablica + migracije
│   ├── middleware/auth.js   # JWT middleware
│   ├── routes/
│   │   ├── auth.js          # register, login, me, password
│   │   ├── trips.js         # CRUD putovanja
│   │   ├── activities.js    # CRUD aktivnosti
│   │   ├── destinations.js  # popis destinacija, favoriti
│   │   ├── budgets.js       # budžeti po kategoriji
│   │   ├── checklists.js    # check-liste po putovanju
│   │   └── stats.js         # statistika
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/      # UI komponente (modali, mapa, grafovi, checklist...)
    │   ├── context/          # AuthContext (login/register/profil)
    │   ├── pages/             # Login, Register, Dashboard, TripDetails, Stats, Home
    │   └── utils/             # api.js (axios instanca), pdfExport, tripStatus
    └── package.json
```

---

## 🗄️ Baza podataka

Tablice se automatski kreiraju pri pokretanju backenda (vidi `backend/config/db.js`):
- `users` – korisnici (ime, email, lozinka (bcrypt), telefon, adresa)
- `destinations` – ponuđene destinacije
- `trips` – putovanja
- `activities` – aktivnosti po putovanju (kategorija, cijena, vrijeme, lokacija...)
- `checklists` – check-liste po putovanju
- `favorites` – favorizirane destinacije po korisniku
- `category_budgets` – budžet po kategoriji za putovanje

## 🔑 Glavne funkcionalnosti

- Registracija (s obaveznim telefonom i adresom) i prijava uz JWT autentifikaciju, s validacijom na klijentu i serveru
- Uređivanje podataka računa (ime, email, telefon, adresa) i promjena lozinke
- CRUD putovanja, aktivnosti, check-liste i budžeta po kategoriji
- Interaktivna karta putovanja (Leaflet + Nominatim geocoding) koja uvijek prikazuje destinaciju putovanja
- Statistika i grafovi troškova (Recharts)
- Izvoz putovanja u PDF
- Tamni način rada (dark mode)
