const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const { memoryStore } = require('./helpers');

async function withServer(notifyAdmin, fn) {
  const store = memoryStore();
  const app = createApp({ store, notifyAdmin, getBotUsername: () => 'test_oquv_bot' });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base, store);
  } finally {
    server.close();
  }
}

const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('kursga yozilish arizasini saqlaydi va adminga xavfsiz HTML yuboradi', async () => {
  const sent = [];
  await withServer(async (html) => { sent.push(html); return true; }, async (base, store) => {
    const res = await post(`${base}/api/enroll`, { course: 'Web Dasturlash', name: '<b>Ali</b>', surname: 'Valiyev', phone: '+998 90 123 45 67' });
    assert.equal(res.status, 201);
    assert.equal(store.all().length, 1);
    assert.equal(store.all()[0].source, 'site');
    assert.match(sent[0], /&lt;b&gt;Ali&lt;\/b&gt;/);
    assert.match(sent[0], /\+998 90 123 45 67/);
  });
});

test('noto\'g\'ri ma\'lumotda 400 va maydon xatolarini qaytaradi', async () => {
  await withServer(async () => true, async (base) => {
    const res = await post(`${base}/api/enroll`, { course: 'Mavjud emas', name: '', surname: 'V', phone: '123' });
    assert.equal(res.status, 400);
    const data = await res.json();
    assert.deepEqual(Object.keys(data.errors).sort(), ['course', 'name', 'phone', 'surname']);
  });
});

test('Telegramga yuborilmasa 502 qaytaradi', async () => {
  await withServer(async () => { throw new Error('network'); }, async (base) => {
    const res = await post(`${base}/api/contact`, { name: 'Ali', phone: '+998901234567', message: 'Salom' });
    assert.equal(res.status, 502);
  });
});

test('chat, config va sayt sahifasi ishlaydi; maxfiy fayllar berilmaydi', async () => {
  await withServer(async () => true, async (base) => {
    const chat = await (await post(`${base}/api/chat`, { message: 'manzil' })).json();
    assert.match(chat.reply, /Chilonzor/);
    assert.deepEqual(await (await fetch(`${base}/api/config`)).json(), { botUsername: 'test_oquv_bot' });
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.doesNotMatch(await page.text(), /api\.telegram\.org\/bot/);
    assert.equal((await fetch(`${base}/server.js`)).status, 404);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
  });
});

test('Telegram sozlanmagan bo\'lsa muvaffaqiyat deb javob bermaydi', async () => {
  await withServer(async () => false, async (base) => {
    const res = await post(`${base}/api/enroll`, { course: 'python', name: 'Ali', surname: 'Valiyev', phone: '+998901234567' });
    assert.equal(res.status, 502);
  });
});

test('satr bo\'lmagan kurs va juda uzun xabar 400 qaytaradi', async () => {
  await withServer(async () => true, async (base) => {
    const bad = await post(`${base}/api/enroll`, { course: { toString: 1 }, name: 'Ali', surname: 'Valiyev', phone: '+998901234567' });
    assert.equal(bad.status, 400);
    const long = await post(`${base}/api/contact`, { name: 'Ali', phone: '+998901234567', message: 'a'.repeat(2001) });
    assert.equal(long.status, 400);
    assert.ok((await long.json()).errors.message);
  });
});
