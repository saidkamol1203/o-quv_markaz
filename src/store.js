const fs = require('fs');
const path = require('path');

const MAX_RECORDS = 1000;

function createStore(filePath) {
  let records = [];
  try {
    records = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!Array.isArray(records)) records = [];
  } catch {
    records = [];
  }

  function persist() {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(records, null, 2));
    fs.renameSync(tmp, filePath);
  }

  return {
    add(record) {
      const entry = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), createdAt: new Date().toISOString(), ...record };
      records.push(entry);
      if (records.length > MAX_RECORDS) records = records.slice(-MAX_RECORDS);
      try {
        persist();
      } catch (err) {
        console.error('Arizani faylga saqlab bo\'lmadi:', err.message);
      }
      return entry;
    },
    recent(limit = 10, type) {
      const list = type ? records.filter((r) => r.type === type) : records;
      return list.slice(-limit).reverse();
    },
    all() {
      return records.slice();
    },
  };
}

module.exports = { createStore };
