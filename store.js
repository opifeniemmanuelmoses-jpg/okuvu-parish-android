const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, 'data', 'db.json');

const DEFAULT_DB = {
  notices: [
    {
      id: 'n-1',
      title: 'Sunday Worship & Choir Rehearsal',
      tag: 'Worship',
      date: '2026-12-27',
      body: 'Main services hold at 8:00 AM and 10:30 AM EAT. Choir meets Thursday at 5:00 PM.'
    },
    {
      id: 'n-2',
      title: 'End-of-Year Thanksgiving Drive',
      tag: 'Parish',
      date: '2026-12-31',
      body: 'Submit thanksgiving pledges via the Give tab or at the parish secretary desk.'
    }
  ],
  events: [
    { id: 'e-1', title: 'Watchnight Service', date: '2026-12-31 21:00', location: 'Main Sanctuary' },
    { id: 'e-2', title: 'New Year Parish Breakfast', date: '2027-01-01 09:30', location: 'Parish Hall' }
  ],
  prayers: [
    { id: 'p-1', author: 'Sarah A.', request: 'Prayers for wisdom for our youth and students.', prayedCount: 12, createdAt: '2026-12-20T08:00:00.000Z' }
  ],
  chat: [
    { id: 'c-1', author: 'Rev. Canon', message: 'Welcome to Okuvu Parish online fellowship. Jesus is the true vine.', createdAt: '2026-12-22T07:00:00.000Z' }
  ],
  donations: []
};

function ensureDb() {
  const dir = path.dirname(DATA_FILE);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DB, null, 2));
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

function writeDb(data) {
  ensureDb();
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

function newId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function getStorageInfo() {
  return { storage: 'json-file', path: DATA_FILE };
}

module.exports = { readDb, writeDb, newId, getStorageInfo };
