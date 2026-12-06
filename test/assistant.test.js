const test = require('node:test');
const assert = require('node:assert');
const { answer } = require('../src/assistant');

test('narx savoliga barcha kurslar narxi bilan javob beradi', () => {
  const r = answer('Kurslar narxi qancha?');
  assert.equal(r.intent, 'price');
  assert.match(r.reply, /2,500,000 so'm/);
});

test('kurs nomi bo\'yicha batafsil ma\'lumot beradi', () => {
  const r = answer('Python kursi haqida');
  assert.equal(r.courseId, 'python');
  assert.match(r.reply, /5 oy/);
});

test('turli apostroflarni tushunadi', () => {
  assert.equal(answer("Qanday ro‘yxatdan o‘taman?").intent, 'enroll');
  assert.equal(answer('Manzilingiz qayerda?').intent, 'address');
});

test('tushunmagan savolga fallback qaytaradi', () => {
  const r = answer('qwerty asdf');
  assert.equal(r.matched, false);
  assert.match(r.reply, /\+998/);
});

test('salomlashuv boshqa savolni yashirmaydi', () => {
  assert.equal(answer('Salom, manzilingiz qayerda?').intent, 'address');
  assert.equal(answer('Salom').intent, 'greeting');
});

test('kurs nomi kalit so\'zlardan ustun turadi', () => {
  assert.equal(answer('Saytda Python Dasturlash kursi qancha?').courseId, 'python');
});
