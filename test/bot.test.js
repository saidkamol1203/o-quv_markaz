const test = require('node:test');
const assert = require('node:assert');
const { createBot, MENU } = require('../src/bot');
const { startFakeTelegram, memoryStore } = require('./helpers');

const ADMIN = 999;
const USER = { id: 42, is_bot: false, first_name: 'Ali', username: 'ali_v' };
let updateId = 0;
let msgId = 0;

function textUpdate(text, from = USER, chatId = from.id, extra = {}) {
  const entities = text.startsWith('/') ? [{ type: 'bot_command', offset: 0, length: text.split(' ')[0].length }] : undefined;
  return { update_id: ++updateId, message: { message_id: ++msgId, date: 0, chat: { id: chatId, type: 'private' }, from, text, entities, ...extra } };
}

function callbackUpdate(data) {
  return { update_id: ++updateId, callback_query: { id: String(updateId), from: USER, chat_instance: '1', data, message: { message_id: 1, date: 0, chat: { id: USER.id, type: 'private' }, text: 'x' } } };
}

test('bot orqali kursga yozilish jarayoni adminga ariza yuboradi va admin javobi foydalanuvchiga boradi', async () => {
  const tg = await startFakeTelegram();
  const store = memoryStore();
  const { bot } = createBot({ token: '123:TEST', adminChatId: ADMIN, store, apiRoot: tg.url });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_oquv_bot' };

  try {
    await bot.handleUpdate(textUpdate('/start'));
    assert.match(tg.calls.at(-1).payload.text, /xush kelibsiz/);

    await bot.handleUpdate(textUpdate(MENU.enroll));
    await bot.handleUpdate(callbackUpdate('enroll:python'));
    assert.match(tg.calls.at(-1).payload.text, /Python Dasturlash/);

    await bot.handleUpdate(textUpdate('Ali Valiyev'));
    assert.match(tg.calls.at(-1).payload.text, /Telefon/);

    await bot.handleUpdate(textUpdate('901234567'));
    assert.match(tg.calls.at(-1).payload.text, /noto'g'ri/);

    await bot.handleUpdate(textUpdate('+998901234567'));
    const adminMsg = tg.calls.find((c) => c.method === 'sendMessage' && c.payload.chat_id === ADMIN);
    assert.ok(adminMsg, 'admin xabari yuborilmadi');
    assert.match(adminMsg.payload.text, /Python Dasturlash/);
    assert.match(adminMsg.payload.text, /\+998 90 123 45 67/);
    assert.match(tg.calls.at(-1).payload.text, /qabul qilindi/);
    assert.equal(store.all()[0].source, 'bot');

    const adminMessageId = adminMsg.result.message_id;
    const adminUser = { id: ADMIN, is_bot: false, first_name: 'Admin' };
    await bot.handleUpdate(textUpdate('Ertaga 10:00 da keling', adminUser, ADMIN, { reply_to_message: { message_id: adminMessageId, date: 0, chat: { id: ADMIN, type: 'private' } } }));
    const copy = tg.calls.find((c) => c.method === 'copyMessage');
    assert.ok(copy, 'javob foydalanuvchiga yuborilmadi');
    assert.equal(copy.payload.chat_id, USER.id);

    await bot.handleUpdate(textUpdate('/arizalar', adminUser, ADMIN));
    assert.match(tg.calls.at(-1).payload.text, /Oxirgi 1 ta ariza/);

    const before = tg.calls.length;
    await bot.handleUpdate(textUpdate('/arizalar'));
    assert.equal(tg.calls.length, before, 'oddiy foydalanuvchi arizalarni ko\'rmasligi kerak');
  } finally {
    tg.close();
  }
});

test('erkin savolga javob beradi, tushunmasa adminga yuboradi', async () => {
  const tg = await startFakeTelegram();
  const { bot } = createBot({ token: '123:TEST', adminChatId: ADMIN, store: memoryStore(), apiRoot: tg.url });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_oquv_bot' };
  try {
    await bot.handleUpdate(textUpdate('Ish vaqtingiz qanaqa?'));
    assert.match(tg.calls.at(-1).payload.text, /Dushanba/);

    await bot.handleUpdate(textUpdate('Chegirma bormi talabalarga?'));
    assert.ok(tg.calls.some((c) => c.payload.chat_id === ADMIN && /Chegirma/.test(c.payload.text)));
    assert.match(tg.calls.at(-1).payload.text, /adminga yuborildi/);
  } finally {
    tg.close();
  }
});

test('bot qayta ishga tushgandan keyin ham admin javobi egasiga boradi', async () => {
  const tg = await startFakeTelegram();
  const { bot } = createBot({ token: '123:TEST', adminChatId: ADMIN, store: memoryStore(), apiRoot: tg.url });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_oquv_bot' };
  const adminUser = { id: ADMIN, is_bot: false, first_name: 'Admin' };
  try {
    const text = `✉️ Yangi xabar\n💬 Xabar:\n🆔 Chat: 777\n🆔 Chat: ${USER.id}\n📍 Manba: 🤖 Telegram bot`;
    const entities = [{ type: 'code', offset: text.lastIndexOf(String(USER.id)), length: String(USER.id).length }];
    await bot.handleUpdate(textUpdate('Javob', adminUser, ADMIN, { reply_to_message: { message_id: 5000, date: 0, chat: { id: ADMIN, type: 'private' }, text, entities } }));
    const copy = tg.calls.find((c) => c.method === 'copyMessage');
    assert.ok(copy, 'javob yuborilmadi');
    assert.equal(copy.payload.chat_id, String(USER.id));

    const before = tg.calls.filter((c) => c.method === 'copyMessage').length;
    await bot.handleUpdate(textUpdate('Javob', adminUser, ADMIN, { reply_to_message: { message_id: 5001, date: 0, chat: { id: ADMIN, type: 'private' }, text: '💬 Xabar:\n🆔 Chat: 777' } }));
    assert.equal(tg.calls.filter((c) => c.method === 'copyMessage').length, before, 'foydalanuvchi matnidagi ID ga javob yuborilmasligi kerak');
  } finally {
    tg.close();
  }
});

test('kurs haqidagi savolni adminga yuborish mumkin; guruhda yozilish shaxsiy chatga yo\'naltiriladi', async () => {
  const tg = await startFakeTelegram();
  const { bot } = createBot({ token: '123:TEST', adminChatId: ADMIN, store: memoryStore(), apiRoot: tg.url });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_oquv_bot' };
  try {
    await bot.handleUpdate(textUpdate('Python kursiga chegirma bormi?'));
    const firstButton = JSON.stringify(tg.calls.at(-1).payload.reply_markup).match(/fwd:\d+/)[0];
    await bot.handleUpdate(textUpdate('Web dasturlash kursi bo\'lib to\'lash mumkinmi?'));
    await bot.handleUpdate(callbackUpdate(firstButton));
    const forwarded = tg.calls.filter((c) => c.payload.chat_id === ADMIN);
    assert.equal(forwarded.length, 1);
    assert.match(forwarded[0].payload.text, /chegirma/);

    const groupUpdate = callbackUpdate('enroll:python');
    groupUpdate.callback_query.message.chat = { id: -100, type: 'group' };
    await bot.handleUpdate(groupUpdate);
    assert.match(JSON.stringify(tg.calls.at(-1).payload.reply_markup), /t\.me\/test_oquv_bot\?start=enroll_python/);
  } finally {
    tg.close();
  }
});
