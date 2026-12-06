const path = require('path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { courses } = require('./content');
const { answer, QUICK_REPLIES } = require('./assistant');
const { validateEnrollment, validateContact } = require('./validate');
const { formatEnrollment, formatContact } = require('./format');

const SEND_FAILED = "Arizani yuborib bo'lmadi. Iltimos, keyinroq urinib ko'ring yoki qo'ng'iroq qiling: +998 90 123 45 67";

function createApp({ store, notifyAdmin, getBotUsername = () => null, trustProxy = false }) {
  const app = express();
  app.set('trust proxy', trustProxy);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  const formLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { ok: false, message: "Juda ko'p so'rov yuborildi. Birozdan keyin urinib ko'ring." },
  });
  const chatLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.get('/api/config', (req, res) => res.json({ botUsername: getBotUsername() }));

  app.get('/api/courses', (req, res) =>
    res.json(courses.map(({ keywords, ...course }) => course)),
  );

  async function deliver(res, record, html) {
    try {
      if (!(await notifyAdmin(html))) throw new Error('Telegram sozlanmagan (BOT_TOKEN/ADMIN_CHAT_ID)');
      res.status(201).json({ ok: true, id: record.id });
    } catch (err) {
      console.error('Telegramga yuborishda xatolik:', err.message);
      res.status(502).json({ ok: false, message: SEND_FAILED });
    }
  }

  app.post('/api/enroll', formLimiter, async (req, res) => {
    const { value, errors } = validateEnrollment(req.body);
    if (errors) return res.status(400).json({ ok: false, errors });
    const record = store.add({ type: 'enrollment', source: 'site', ...value });
    return deliver(res, record, formatEnrollment(record));
  });

  app.post('/api/contact', formLimiter, async (req, res) => {
    const { value, errors } = validateContact(req.body);
    if (errors) return res.status(400).json({ ok: false, errors });
    const record = store.add({ type: 'contact', source: 'site', ...value });
    return deliver(res, record, formatContact(record));
  });

  app.post('/api/chat', chatLimiter, (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.slice(0, 500) : '';
    const result = answer(message);
    res.json({ reply: result.reply, matched: result.matched, courseId: result.courseId || null, quickReplies: QUICK_REPLIES });
  });

  app.use('/api', (req, res) => res.status(404).json({ ok: false, message: 'Topilmadi' }));

  app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

  return app;
}

module.exports = { createApp };
