const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

// Aiven (i većina cloud MySQL providera) zahtijeva SSL konekciju.
// Postavi DB_SSL=true u .env kad se spajaš na Aiven; lokalno (XAMPP) ostaje isključeno.
const useSSL = process.env.DB_SSL === 'true';

// Aiven koristi vlastiti CA certifikat koji nije u Node.js standardnoj listi
// povjerljivih izdavača, pa ga moramo eksplicitno dati. Postavi DB_CA_CERT
// env varijablu na cijeli sadržaj ca.pem fajla (uključujući BEGIN/END linije).
const sslConfig = useSSL
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
      ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {})
    }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'travel_planner',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  ...(useSSL ? { ssl: sslConfig } : {})
});

const DESTINATIONS = [
  { name: 'Rim', country: 'Italija', continent: 'Europa', description: 'Vječni grad pun povijesti, Koloseuma i izvrsne hrane.', image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=600&q=80', avg_temp: 20, currency: 'EUR', language: 'Talijanski', timezone: 'UTC+1' },
  { name: 'Pariz', country: 'Francuska', continent: 'Europa', description: 'Grad svjetlosti, Eiffelovog tornja i romantike.', image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=600&q=80', avg_temp: 15, currency: 'EUR', language: 'Francuski', timezone: 'UTC+1' },
  { name: 'Barcelona', country: 'Španjolska', continent: 'Europa', description: 'Gaudijev grad s predivnim plažama i živahnim noćnim životom.', image: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?w=600&q=80', avg_temp: 22, currency: 'EUR', language: 'Španjolski', timezone: 'UTC+1' },
  { name: 'London', country: 'Ujedinjeno Kraljevstvo', continent: 'Europa', description: 'Kozmopolitska metropola s bogatom kulturom i poviješću.', image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=600&q=80', avg_temp: 12, currency: 'GBP', language: 'Engleski', timezone: 'UTC+0' },
  { name: 'Dubrovnik', country: 'Hrvatska', continent: 'Europa', description: 'Biser Jadrana, stari grad i kristalno more.', image: 'https://images.unsplash.com/photo-1592486058517-36236ba247c8?w=600&q=80', avg_temp: 23, currency: 'EUR', language: 'Hrvatski', timezone: 'UTC+1' },
  { name: 'Santorini', country: 'Grčka', continent: 'Europa', description: 'Bijele kuće, plavi kupoli i zalasci sunca iznad Egejskog mora.', image: 'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=600&q=80', avg_temp: 25, currency: 'EUR', language: 'Grčki', timezone: 'UTC+2' },
  { name: 'Amsterdam', country: 'Nizozemska', continent: 'Europa', description: 'Grad kanala, bicikala, muzeja i tolerancije.', image: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?w=600&q=80', avg_temp: 13, currency: 'EUR', language: 'Nizozemski', timezone: 'UTC+1' },
  { name: 'Beč', country: 'Austrija', continent: 'Europa', description: 'Carska elegancija, klasična glazba i bečke kafane.', image: 'https://images.unsplash.com/photo-1516550893923-42d28e5677af?w=600&q=80', avg_temp: 14, currency: 'EUR', language: 'Njemački', timezone: 'UTC+1' },
  { name: 'Prag', country: 'Češka', continent: 'Europa', description: 'Zlatni grad s prekrasnom starom jezgrom i pivom.', image: 'https://images.unsplash.com/photo-1541849546-216549ae216d?w=600&q=80', avg_temp: 12, currency: 'CZK', language: 'Češki', timezone: 'UTC+1' },
  { name: 'Istanbul', country: 'Turska', continent: 'Azija/Europa', description: 'Most između istoka i zapada, džamije i bazari.', image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=600&q=80', avg_temp: 18, currency: 'TRY', language: 'Turski', timezone: 'UTC+3' },
  { name: 'Tokio', country: 'Japan', continent: 'Azija', description: 'Futuristički megalopolis s dubokom tradicijom i odličnom hranom.', image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=600&q=80', avg_temp: 16, currency: 'JPY', language: 'Japanski', timezone: 'UTC+9' },
  { name: 'Bali', country: 'Indonezija', continent: 'Azija', description: 'Tropski raj s rižinim terasama, hramovima i surferima.', image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=600&q=80', avg_temp: 30, currency: 'IDR', language: 'Balineski', timezone: 'UTC+8' },
  { name: 'New York', country: 'SAD', continent: 'Sjeverna Amerika', description: 'Grad koji nikad ne spava — Times Square, Central Park, Broadway.', image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?w=600&q=80', avg_temp: 13, currency: 'USD', language: 'Engleski', timezone: 'UTC-5' },
  { name: 'Marrakech', country: 'Maroko', continent: 'Afrika', description: 'Šarena medina, začini, tepihi i marokanski čaj.', image: 'https://images.unsplash.com/photo-1597211684565-dca64d72bdfe?w=600&q=80', avg_temp: 24, currency: 'MAD', language: 'Arapski', timezone: 'UTC+1' },
  { name: 'Sydney', country: 'Australija', continent: 'Australija', description: 'Opera House, Bondi Beach i australski način života.', image: 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=600&q=80', avg_temp: 22, currency: 'AUD', language: 'Engleski', timezone: 'UTC+10' },
  { name: 'Lisabon', country: 'Portugal', continent: 'Europa', description: 'Grad sedam brežuljaka, fada i pastel de nata.', image: 'https://images.unsplash.com/photo-1558370781-d6196949e317?w=600&q=80', avg_temp: 18, currency: 'EUR', language: 'Portugalski', timezone: 'UTC+0' },
  { name: 'Hvar', country: 'Hrvatska', continent: 'Europa', description: 'Najsunčaniji otok Jadrana s lavandom i vrhunskim vinom.', image: 'https://images.unsplash.com/photo-1602168936920-c92723e6f5ed?w=600&q=80', avg_temp: 26, currency: 'EUR', language: 'Hrvatski', timezone: 'UTC+1' },
  { name: 'Dubai', country: 'UAE', continent: 'Azija', description: 'Luksuz, neboderi i pustinjske avanture na jednom mjestu.', image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=600&q=80', avg_temp: 32, currency: 'AED', language: 'Arapski', timezone: 'UTC+4' },
  { name: 'Reykjavik', country: 'Island', continent: 'Europa', description: 'Sjeverno svjetlo, gejziri i ledenjaci u zemlji vatre i leda.', image: 'https://images.unsplash.com/photo-1520769945061-0a448c463865?w=600&q=80', avg_temp: 5, currency: 'ISK', language: 'Islandski', timezone: 'UTC+0' },
  { name: 'Singapur', country: 'Singapur', continent: 'Azija', description: 'Futuristički grad-država s kulturnom raznolikošću i uličnom hranom.', image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=600&q=80', avg_temp: 31, currency: 'SGD', language: 'Engleski', timezone: 'UTC+8' },
];

const initDB = async () => {
  try {
    const conn = await pool.getConnection();
    console.log('MySQL spojen!');

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(30),
        address VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS destinations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        country VARCHAR(100) NOT NULL,
        continent VARCHAR(100),
        description TEXT,
        image VARCHAR(500),
        avg_temp INT DEFAULT 20,
        currency VARCHAR(10) DEFAULT 'EUR',
        language VARCHAR(100),
        timezone VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS trips (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        name VARCHAR(100) NOT NULL,
        destination_id INT,
        destination VARCHAR(100),
        description TEXT,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        budget DECIMAL(10,2) DEFAULT 0,
        color VARCHAR(20) DEFAULT '#1D9E75',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
      )
    `);

    await conn.execute(`
      CREATE TABLE IF NOT EXISTS activities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trip_id INT NOT NULL,
        user_id INT NOT NULL,
        name VARCHAR(100) NOT NULL,
        description TEXT,
        category ENUM('smještaj','prijevoz','hrana','atrakcija','kupovina','ostalo') DEFAULT 'ostalo',
        price DECIMAL(10,2) DEFAULT 0,
        date DATE NULL,
        end_date DATE NULL,
        time VARCHAR(10),
        end_time VARCHAR(10),
        duration_minutes INT NULL,
        location VARCHAR(200),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS checklists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trip_id INT NOT NULL,
        user_id INT NOT NULL,
        name VARCHAR(200) NOT NULL,
        checked TINYINT(1) DEFAULT 0,
        category VARCHAR(50) DEFAULT 'ostalo',
        sort_order INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Favoriti destinacija po korisniku
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        destination_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_user_dest (user_id, destination_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
      )
    `);

    // Migracije za postojeće baze (silently ignore ako stupac već postoji)
    const safeAlter = async (sql) => {
      try { await conn.execute(sql); } catch (e) { /* ignore */ }
    };
    await safeAlter("ALTER TABLE activities ADD COLUMN end_date DATE NULL AFTER date");
    await safeAlter("ALTER TABLE activities ADD COLUMN end_time VARCHAR(10) NULL AFTER time");
    await safeAlter("ALTER TABLE activities ADD COLUMN duration_minutes INT NULL AFTER end_time");
    await safeAlter("ALTER TABLE users ADD COLUMN phone VARCHAR(30) NULL AFTER password");
    await safeAlter("ALTER TABLE users ADD COLUMN address VARCHAR(255) NULL AFTER phone");
    await safeAlter("ALTER TABLE activities MODIFY date DATE NULL");
    await safeAlter("ALTER TABLE checklists ADD COLUMN category VARCHAR(50) DEFAULT 'ostalo' AFTER checked");
    await safeAlter("ALTER TABLE checklists ADD COLUMN sort_order INT DEFAULT 0 AFTER category");

    // Sub-budgeti po kategoriji za putovanje
    await conn.execute(`
      CREATE TABLE IF NOT EXISTS category_budgets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        trip_id INT NOT NULL,
        category ENUM('smještaj','prijevoz','hrana','atrakcija','kupovina','ostalo') NOT NULL,
        budget_amount DECIMAL(10,2) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_trip_category (trip_id, category),
        FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
      )
    `);
     
    
    // Umetni destinacije ako tablica prazna
    const [existing] = await conn.execute('SELECT COUNT(*) as cnt FROM destinations');
    if (existing[0].cnt === 0) {
      for (const d of DESTINATIONS) {
        await conn.execute(
          'INSERT INTO destinations (name, country, continent, description, image, avg_temp, currency, language, timezone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [d.name, d.country, d.continent, d.description, d.image, d.avg_temp, d.currency, d.language, d.timezone]
        );
      }
      console.log(`Uneseno ${DESTINATIONS.length} destinacija.`);
    }

    conn.release();
    console.log('Tablice su spremne.');
  } catch (err) {
    console.error('Greška pri spajanju na MySQL:', err.message);
    process.exit(1);
  }
};

module.exports = { pool, initDB };
