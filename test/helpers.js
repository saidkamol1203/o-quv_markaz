const http = require('http');

function startFakeTelegram() {
  const calls = [];
  let messageId = 100;
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const method = req.url.split('/').pop();
      let payload = {};
      try { payload = JSON.parse(body || '{}'); } catch { payload = { raw: body }; }
      let result = true;
      if (method === 'getMe') result = { id: 1, is_bot: true, first_name: 'Test', username: 'test_oquv_bot' };
      if (method === 'sendMessage' || method === 'copyMessage') result = { message_id: ++messageId, chat: { id: payload.chat_id }, date: 0, text: payload.text };
      calls.push({ method, payload, result });
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ok: true, result }));
    });
  });
  return new Promise((resolve) => {
    server.listen(0, () => resolve({ url: `http://127.0.0.1:${server.address().port}`, calls, close: () => server.close() }));
  });
}

function memoryStore() {
  const records = [];
  return {
    add(r) { const e = { id: String(records.length + 1), createdAt: new Date().toISOString(), ...r }; records.push(e); return e; },
    recent(limit = 10, type) { return (type ? records.filter((r) => r.type === type) : records).slice(-limit).reverse(); },
    all() { return records.slice(); },
  };
}

module.exports = { startFakeTelegram, memoryStore };
