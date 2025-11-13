// server.mjs
import express from 'express';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const dbPromise = open({
  filename: './data.db',
  driver: sqlite3.Database,
});

const STATUSES = [
  { status: 'Representation', color: 'green' },
  { status: 'No Representation', color: 'red' },
  { status: 'Pending Judgement', color: 'purple' },
  { status: 'Pending Hearing', color: 'pink' },
];

function startOfWeek(d) {
  const date = new Date(d);
  const day = date.getDay(); // Sunday=0
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday as start
  return new Date(date.setDate(diff));
}

async function initDb() {
  const db = await dbPromise;

  await db.exec(`
    CREATE TABLE IF NOT EXISTS counties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS courts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      county_id INTEGER,
      name TEXT,
      court_type TEXT
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      court_id INTEGER,
      title TEXT,
      status TEXT,
      date TEXT,
      week_start TEXT
    );
  `);

  // --- Prefill counties ---
  const count = await db.get('SELECT COUNT(*) AS c FROM counties');
  if (count.c === 0) {
    const counties = [
      'Nairobi',
      'Mombasa',
      'Kisumu',
      'Nakuru',
      'Eldoret',
      'Machakos',
      'Garissa',
      'Nyeri',
      'Meru',
      'Kakamega',
    ];
    for (const c of counties) {
      await db.run('INSERT INTO counties (name) VALUES (?)', [c]);
    }
  }

  // --- Prefill courts ---
  const courtCount = await db.get('SELECT COUNT(*) AS c FROM courts');
  if (courtCount.c === 0) {
    const allCounties = await db.all('SELECT * FROM counties');
    for (const c of allCounties) {
      await db.run(
        'INSERT INTO courts (county_id, name, court_type) VALUES (?,?,?)',
        [c.id, `${c.name} Law Courts`, 'High Court']
      );
      await db.run(
        'INSERT INTO courts (county_id, name, court_type) VALUES (?,?,?)',
        [c.id, `${c.name} Magistrates Court`, 'Magistrate']
      );
    }
  }

  await generateWeeklyCases();
}

async function generateWeeklyCases() {
  const db = await dbPromise;
  const today = new Date();
  const weekStart = startOfWeek(today).toISOString().split('T')[0];

  const existing = await db.get(
    'SELECT COUNT(*) AS c FROM cases WHERE week_start = ?',
    [weekStart]
  );

  if (existing.c > 0) return; // already generated this week

  console.log('🆕 Generating new weekly causelist...');

  // Clear old cases
  await db.run('DELETE FROM cases');

  const courts = await db.all('SELECT * FROM courts');
  for (const court of courts) {
    for (let i = 0; i < 10; i++) {
      const randomStatus =
        STATUSES[Math.floor(Math.random() * STATUSES.length)];
      const randomDay = new Date(today);
      randomDay.setDate(today.getDate() - Math.floor(Math.random() * 7));
      const formattedDate = randomDay.toISOString().split('T')[0];
      await db.run(
        'INSERT INTO cases (court_id, title, status, date, week_start) VALUES (?,?,?,?,?)',
        [
          court.id,
          `Case #${i + 1} - ${court.name}`,
          randomStatus.status,
          formattedDate,
          weekStart,
        ]
      );
    }
  }
  console.log('✅ Weekly causelist updated for week of', weekStart);
}

await initDb();

// --- Auto-check every 24 hours ---
setInterval(generateWeeklyCases, 1000 * 60 * 60 * 24);

// --- API Routes ---
app.get('/api/counties', async (req, res) => {
  const db = await dbPromise;
  res.json(await db.all('SELECT * FROM counties'));
});

app.get('/api/courts/:countyId', async (req, res) => {
  const db = await dbPromise;
  res.json(
    await db.all('SELECT * FROM courts WHERE county_id = ?', [
      req.params.countyId,
    ])
  );
});

app.get('/api/cases/:courtId', async (req, res) => {
  const db = await dbPromise;
  const rows = await db.all('SELECT * FROM cases WHERE court_id = ?', [
    req.params.courtId,
  ]);
  res.json(rows);
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`✅ Server running on http://localhost:${PORT}`)
);
