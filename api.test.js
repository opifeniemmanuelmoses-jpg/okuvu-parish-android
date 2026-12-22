const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');

const tmpDb = path.join(os.tmpdir(), `okuvu-test-${Date.now()}.json`);
process.env.DATA_FILE = tmpDb;

const app = require('../server/index');

function requestJson(server, method, urlPath, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {})
        }
      },
      (res) => {
        let chunks = '';
        res.on('data', (c) => (chunks += c));
        res.on('end', () => {
          resolve({ status: res.statusCode, json: JSON.parse(chunks || '{}') });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('API health, notices, prayers, and donations flow', async (t) => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  t.after(() => {
    server.close();
    if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
  });

  const health = await requestJson(server, 'GET', '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.ok, true);

  const createdNotice = await requestJson(server, 'POST', '/api/notices', {
    title: 'Test Notice',
    body: 'Testing GitHub build',
    tag: 'QA'
  });
  assert.equal(createdNotice.status, 201);
  assert.equal(createdNotice.json.item.title, 'Test Notice');

  const prayer = await requestJson(server, 'POST', '/api/prayers', {
    author: 'Tester',
    request: 'Grace for testing'
  });
  assert.equal(prayer.status, 201);

  const prayed = await requestJson(server, 'POST', `/api/prayers/${prayer.json.item.id}/pray`);
  assert.equal(prayed.status, 200);
  assert.equal(prayed.json.item.prayedCount, 1);

  const donation = await requestJson(server, 'POST', '/api/donations', {
    donorName: 'Test Member',
    amount: 10000,
    currency: 'UGX',
    fund: 'Tithe',
    method: 'MTN MoMo'
  });
  assert.equal(donation.status, 201);
  assert.ok(donation.json.item.reference.startsWith('OKV-'));
});
