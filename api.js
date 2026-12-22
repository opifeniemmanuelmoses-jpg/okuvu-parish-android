const express = require('express');
const crypto = require('crypto');
const { readDb, writeDb, newId, getStorageInfo } = require('../store');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({
    ok: true,
    service: 'okuvu-parish-api',
    timestamp: new Date().toISOString(),
    ...getStorageInfo()
  });
});

router.get('/notices', (req, res) => {
  const db = readDb();
  res.json({ items: db.notices });
});

router.post('/notices', (req, res) => {
  const { title, body, tag, date } = req.body || {};
  if (!title || !body) {
    return res.status(400).json({ error: 'title and body are required' });
  }
  const db = readDb();
  const item = {
    id: newId('n'),
    title: String(title).trim(),
    body: String(body).trim(),
    tag: String(tag || 'Announcement').trim(),
    date: date ? String(date) : new Date().toISOString().slice(0, 10)
  };
  db.notices.unshift(item);
  writeDb(db);
  res.status(201).json({ item });
});

router.get('/events', (req, res) => {
  const db = readDb();
  res.json({ items: db.events });
});

router.get('/prayers', (req, res) => {
  const db = readDb();
  res.json({ items: db.prayers });
});

router.post('/prayers', (req, res) => {
  const { author, request } = req.body || {};
  if (!request) {
    return res.status(400).json({ error: 'request is required' });
  }
  const db = readDb();
  const item = {
    id: newId('p'),
    author: String(author || 'Anonymous').trim(),
    request: String(request).trim(),
    prayedCount: 0,
    createdAt: new Date().toISOString()
  };
  db.prayers.unshift(item);
  writeDb(db);
  res.status(201).json({ item });
});

router.post('/prayers/:id/pray', (req, res) => {
  const db = readDb();
  const item = db.prayers.find((p) => p.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Prayer not found' });
  }
  item.prayedCount = Number(item.prayedCount || 0) + 1;
  writeDb(db);
  res.json({ item });
});

router.get('/chat', (req, res) => {
  const db = readDb();
  res.json({ items: db.chat });
});

router.post('/chat', (req, res) => {
  const { author, message } = req.body || {};
  if (!author || !message) {
    return res.status(400).json({ error: 'author and message are required' });
  }
  const db = readDb();
  const item = {
    id: newId('c'),
    author: String(author).trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString()
  };
  db.chat.push(item);
  writeDb(db);
  res.status(201).json({ item });
});

router.get('/donations', (req, res) => {
  const db = readDb();
  res.json({ items: db.donations });
});

router.post('/donations', (req, res) => {
  const { donorName, amount, currency, fund, method } = req.body || {};
  const numericAmount = Number(amount);
  if (!donorName || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'donorName and a positive amount are required' });
  }
  const db = readDb();
  const reference = `OKV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const item = {
    id: newId('d'),
    reference,
    donorName: String(donorName).trim(),
    amount: numericAmount,
    currency: String(currency || 'UGX').trim(),
    fund: String(fund || 'Tithe').trim(),
    method: String(method || 'MTN MoMo').trim(),
    status: 'recorded',
    createdAt: new Date().toISOString()
  };
  db.donations.unshift(item);
  writeDb(db);
  res.status(201).json({ item });
});

module.exports = router;
