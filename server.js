require('dotenv').config();
const path = require('path');
const { createApp } = require('./src/app');
const { createBot } = require('./src/bot');
const { createStore } = require('./src/store');

const PORT = Number(process.env.PORT) || 5000;
const { BOT_TOKEN, ADMIN_CHAT_ID } = process.env;
const PUBLIC_URL = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL;

const store = createStore(process.env.DATA_FILE || path.join(__dirname, 'data', 'applications.json'));

let telegram = null;
let botUsername = process.env.BOT_USERNAME || null;

if (BOT_TOKEN) {
  telegram = createBot({ token: BOT_TOKEN, adminChatId: ADMIN_CHAT_ID, store, apiRoot: process.env.TELEGRAM_API_ROOT });
  if (!ADMIN_CHAT_ID) console.warn("ADMIN_CHAT_ID ko'rsatilmagan: arizalar Telegramga yuborilmaydi. Botga /id yozib, chat ID ni oling.");
} else {
  console.warn("BOT_TOKEN ko'rsatilmagan: bot ishlamaydi, arizalar faqat data/ papkasiga saqlanadi.");
}

async function notifyAdmin(html) {
  if (!telegram || !ADMIN_CHAT_ID) return false;
  return telegram.notifyAdmin(html);
}

function trustProxySetting(value = process.env.TRUST_PROXY) {
  if (value === undefined || value === '') return process.env.RENDER ? 1 : false;
  return /^\d+$/.test(value) ? Number(value) : value;
}

const app = createApp({ store, notifyAdmin, getBotUsername: () => botUsername, trustProxy: trustProxySetting() });

async function start() {
  if (telegram) {
    const { bot } = telegram;
    const me = await bot.telegram.getMe();
    botUsername = botUsername || me.username;
    if (PUBLIC_URL) {
      app.use(await bot.createWebhook({ domain: PUBLIC_URL, drop_pending_updates: false }));
      console.log(`Bot @${me.username} webhook rejimida ishlamoqda`);
    } else {
      await bot.telegram.deleteWebhook();
      bot.launch().catch((err) => console.error('Bot polling xatoligi:', err));
      console.log(`Bot @${me.username} polling rejimida ishlamoqda`);
    }
    const stop = (signal) => {
      try {
        bot.stop(signal);
      } catch {
        // webhook rejimida bot.stop() kerak emas
      }
      process.exit(0);
    };
    process.once('SIGINT', () => stop('SIGINT'));
    process.once('SIGTERM', () => stop('SIGTERM'));
  }

  app.listen(PORT, () => console.log(`Sayt: http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error('Ishga tushirishda xatolik:', err);
  process.exit(1);
});
