const { Telegraf, Markup } = require('telegraf');
const { center, courses, faq, findCourse, formatPrice } = require('./content');
const { answer, courseDetails } = require('./assistant');
const { formatEnrollment, formatContact, formatRecordShort, escapeHtml } = require('./format');
const { normalizePhone, MAX_MESSAGE } = require('./validate');

const MENU = {
  courses: '📚 Kurslar',
  enroll: '📝 Kursga yozilish',
  about: 'ℹ️ Biz haqimizda',
  contact: '📞 Aloqa',
  faq: '❓ Savol-javob',
  ask: '✉️ Savol yuborish',
};
const CANCEL = '❌ Bekor qilish';
const SHARE_PHONE = '📱 Raqamni yuborish';
const MAX_REPLY_TARGETS = 500;

const mainMenu = Markup.keyboard([
  [MENU.courses, MENU.enroll],
  [MENU.about, MENU.contact],
  [MENU.faq, MENU.ask],
]).resize();

const cancelMenu = Markup.keyboard([[CANCEL]]).resize();
const phoneMenu = Markup.keyboard([[Markup.button.contactRequest(SHARE_PHONE)], [CANCEL]]).resize();

function coursesKeyboard(prefix) {
  return Markup.inlineKeyboard(courses.map((c) => [Markup.button.callback(`${c.name} — ${formatPrice(c.price)}`, `${prefix}:${c.id}`)]));
}

function chatIdFromNotification(message) {
  const entity = (message.entities || []).filter((e) => e.type === 'code').pop();
  const value = entity && (message.text || '').substr(entity.offset, entity.length);
  return /^-?\d+$/.test(value || '') ? value : undefined;
}

function createBot({ token, adminChatId, store, apiRoot }) {
  const bot = new Telegraf(token, apiRoot ? { telegram: { apiRoot } } : {});
  const states = new Map();
  const replyTargets = new Map();
  const pendingQuestions = new Map();
  let questionSeq = 0;
  const isAdminChat = (ctx) => Boolean(adminChatId) && String(ctx.chat?.id) === String(adminChatId);

  async function notifyAdmin(html, replyToChatId) {
    if (!adminChatId) return false;
    const sent = await bot.telegram.sendMessage(adminChatId, html, { parse_mode: 'HTML' });
    if (replyToChatId) {
      replyTargets.set(sent.message_id, replyToChatId);
      if (replyTargets.size > MAX_REPLY_TARGETS) replyTargets.delete(replyTargets.keys().next().value);
    }
    return true;
  }

  async function startEnroll(ctx, course) {
    if (ctx.chat.type !== 'private') {
      const url = `https://t.me/${ctx.botInfo.username}?start=enroll_${course.id}`;
      return ctx.reply(`📝 «${course.name}» kursiga yozilish uchun botga shaxsiy xabar yozing:`, Markup.inlineKeyboard([[Markup.button.url('📝 Yozilish', url)]]));
    }
    states.set(ctx.from.id, { step: 'name', course: course.name });
    await ctx.reply(`📝 «${course.name}» kursiga yozilish.\n\nIsm va familiyangizni yozing:`, cancelMenu);
  }

  async function finishEnroll(ctx, state, phone) {
    states.delete(ctx.from.id);
    const record = store.add({
      type: 'enrollment',
      source: 'bot',
      course: state.course,
      name: state.name,
      phone,
      username: ctx.from.username,
      chatId: ctx.chat.id,
    });
    let delivered = false;
    try {
      delivered = await notifyAdmin(formatEnrollment(record), ctx.chat.id);
    } catch (err) {
      console.error('Adminga yuborib bo\'lmadi:', err.message);
    }
    if (!delivered) {
      return ctx.reply(`Arizani hozir yuborib bo'lmadi. Iltimos, keyinroq urinib ko'ring yoki qo'ng'iroq qiling: ${center.phones[0]}`, mainMenu);
    }
    return ctx.reply(
      `✅ Arizangiz qabul qilindi!\n\n📚 Kurs: ${state.course}\n👤 ${state.name}\n📞 ${phone}\n\nTez orada siz bilan bog'lanamiz.`,
      mainMenu,
    );
  }

  async function forwardQuestion(ctx, text) {
    const record = store.add({
      type: 'contact',
      source: 'bot',
      name: [ctx.from.first_name, ctx.from.last_name].filter(Boolean).join(' ') || 'Telegram foydalanuvchi',
      username: ctx.from.username,
      message: text,
      chatId: ctx.chat.id,
    });
    let delivered = false;
    try {
      delivered = await notifyAdmin(formatContact(record), ctx.chat.id);
    } catch (err) {
      console.error('Adminga yuborib bo\'lmadi:', err.message);
    }
    await ctx.reply(
      delivered
        ? '✅ Savolingiz adminga yuborildi. Javob shu yerga keladi.'
        : `Savolingizni hozir yuborib bo'lmadi. Iltimos, qo'ng'iroq qiling: ${center.phones[0]}`,
      mainMenu,
    );
  }

  bot.start(async (ctx) => {
    states.delete(ctx.from.id);
    const payload = ctx.payload || '';
    if (payload.startsWith('enroll_')) {
      const course = findCourse(payload.slice('enroll_'.length));
      if (course) return startEnroll(ctx, course);
    }
    const name = escapeHtml(ctx.from.first_name || '');
    await ctx.replyWithHTML(
      `Assalomu alaykum, <b>${name}</b>! 👋\n\n<b>${center.name}</b> botiga xush kelibsiz.\nBu yerda kurslar bilan tanishishingiz, kursga yozilishingiz va savol berishingiz mumkin.\n\nQuyidagi menyudan tanlang 👇`,
      mainMenu,
    );
  });

  bot.command('menu', (ctx) => {
    states.delete(ctx.from.id);
    return ctx.reply('Asosiy menyu 👇', mainMenu);
  });

  bot.help((ctx) => {
    const lines = [
      '/start — boshlash',
      '/menu — asosiy menyu',
      '/kurslar — kurslar ro\'yxati',
      '/id — chat ID ni bilish',
    ];
    if (isAdminChat(ctx)) lines.push('', 'Admin:', '/arizalar — oxirgi arizalar', '/xabarlar — oxirgi xabarlar', '/statistika — statistika');
    return ctx.reply(lines.join('\n'));
  });

  bot.command('id', (ctx) => ctx.replyWithHTML(`Chat ID: <code>${ctx.chat.id}</code>`));

  bot.command('kurslar', (ctx) => ctx.reply('📚 Kurslarimiz — batafsil ko\'rish uchun tanlang:', coursesKeyboard('course')));

  bot.command('arizalar', (ctx) => {
    if (!isAdminChat(ctx)) return undefined;
    const list = store.recent(10, 'enrollment');
    if (!list.length) return ctx.reply('Hozircha arizalar yo\'q.');
    return ctx.replyWithHTML(`📋 <b>Oxirgi ${list.length} ta ariza:</b>\n\n${list.map(formatRecordShort).join('\n\n')}`);
  });

  bot.command('xabarlar', (ctx) => {
    if (!isAdminChat(ctx)) return undefined;
    const list = store.recent(10, 'contact');
    if (!list.length) return ctx.reply('Hozircha xabarlar yo\'q.');
    return ctx.replyWithHTML(`✉️ <b>Oxirgi ${list.length} ta xabar:</b>\n\n${list.map(formatRecordShort).join('\n\n')}`);
  });

  bot.command('statistika', (ctx) => {
    if (!isAdminChat(ctx)) return undefined;
    const all = store.all();
    const enrollments = all.filter((r) => r.type === 'enrollment');
    const byCourse = courses
      .map((c) => `• ${escapeHtml(c.name)}: ${enrollments.filter((r) => r.course === c.name).length}`)
      .join('\n');
    const fromSite = all.filter((r) => r.source === 'site').length;
    return ctx.replyWithHTML(
      `📊 <b>Statistika</b>\n\nArizalar: <b>${enrollments.length}</b>\nXabarlar: <b>${all.length - enrollments.length}</b>\nSaytdan: ${fromSite}, botdan: ${all.length - fromSite}\n\n<b>Kurslar bo'yicha:</b>\n${byCourse}`,
    );
  });

  bot.hears(MENU.courses, (ctx) => ctx.reply('📚 Kurslarimiz — batafsil ko\'rish uchun tanlang:', coursesKeyboard('course')));

  bot.hears(MENU.enroll, (ctx) => ctx.reply('📝 Qaysi kursga yozilmoqchisiz?', coursesKeyboard('enroll')));

  bot.hears(MENU.about, (ctx) =>
    ctx.replyWithHTML(
      `🎓 <b>${center.name}</b>\n\nProfessional ta'lim va malaka oshirish markazi. 5 yildan beri talabalarga zamonaviy kasblarni o'rgatib kelmoqdamiz.\n\n• Tajribali o'qituvchilar\n• Kichik guruhlar va individual yondashuv\n• Amaliy loyihalar va portfolio\n• Online va offline format\n• Ish topishda yordam`,
    ),
  );

  bot.hears(MENU.contact, (ctx) =>
    ctx.replyWithHTML(
      `📍 <b>Manzil:</b> ${center.address}\n📞 <b>Telefon:</b> ${center.phones.join(', ')}\n📧 <b>Email:</b> ${center.email}\n✈️ <b>Telegram:</b> ${center.telegram}\n\n🕐 <b>Ish vaqti:</b>\n${center.hours.join('\n')}`,
      Markup.inlineKeyboard([[Markup.button.url('🗺 Xaritada ko\'rish', center.mapUrl)]]),
    ),
  );

  bot.hears(MENU.faq, (ctx) =>
    ctx.replyWithHTML(faq.map((f) => `❓ <b>${escapeHtml(f.question)}</b>\n${escapeHtml(f.answer)}`).join('\n\n')),
  );

  bot.hears(MENU.ask, (ctx) => {
    states.set(ctx.from.id, { step: 'ask' });
    return ctx.reply('✉️ Savolingizni yozing, admin javob beradi:', cancelMenu);
  });

  bot.hears(CANCEL, (ctx) => {
    states.delete(ctx.from.id);
    return ctx.reply('Bekor qilindi.', mainMenu);
  });

  bot.action(/^course:(\w+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const course = findCourse(ctx.match[1]);
    if (!course) return;
    await ctx.editMessageText(courseDetails(course), Markup.inlineKeyboard([
      [Markup.button.callback('📝 Shu kursga yozilish', `enroll:${course.id}`)],
      [Markup.button.callback('⬅️ Orqaga', 'courses')],
    ])).catch(() => {});
  });

  bot.action('courses', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.editMessageText('📚 Kurslarimiz — batafsil ko\'rish uchun tanlang:', coursesKeyboard('course')).catch(() => {});
  });

  bot.action(/^fwd:(\d+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const pending = pendingQuestions.get(ctx.match[1]);
    if (!pending || pending.userId !== ctx.from.id) return ctx.reply('Savolingizni qaytadan yozing:', cancelMenu);
    pendingQuestions.delete(ctx.match[1]);
    return forwardQuestion(ctx, pending.text);
  });

  bot.action(/^enroll:(\w+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const course = findCourse(ctx.match[1]);
    if (course) await startEnroll(ctx, course);
  });

  bot.on('contact', async (ctx) => {
    const state = states.get(ctx.from.id);
    if (!state || state.step !== 'phone') return ctx.reply('Asosiy menyu 👇', mainMenu);
    const { contact } = ctx.message;
    if (contact.user_id && contact.user_id !== ctx.from.id) {
      return ctx.reply('Iltimos, o\'zingizning raqamingizni yuboring.', phoneMenu);
    }
    const digits = contact.phone_number.replace(/\D/g, '');
    return finishEnroll(ctx, state, normalizePhone(`+${digits}`) || `+${digits}`);
  });

  bot.on('message', async (ctx, next) => {
    if (isAdminChat(ctx) && ctx.message.reply_to_message) {
      const original = ctx.message.reply_to_message;
      const target = replyTargets.get(original.message_id) || chatIdFromNotification(original);
      if (!target) return ctx.reply('Bu xabar egasi topilmadi (bot qayta ishga tushgan bo\'lishi mumkin).');
      await ctx.telegram.sendMessage(target, `📩 ${center.name} javobi:`);
      await ctx.telegram.copyMessage(target, ctx.chat.id, ctx.message.message_id);
      return ctx.reply('✅ Javob yuborildi.');
    }
    return next();
  });

  bot.on('text', async (ctx) => {
    if (ctx.chat.type !== 'private') return undefined;
    const text = ctx.message.text.trim();
    const state = states.get(ctx.from.id);

    if (state?.step === 'name') {
      if (text.length < 3 || text.length > 80 || /\d/.test(text)) {
        return ctx.reply('Iltimos, ism va familiyangizni to\'g\'ri yozing (masalan: Ali Valiyev):', cancelMenu);
      }
      state.name = text;
      state.step = 'phone';
      return ctx.reply('📞 Telefon raqamingizni yuboring (tugmani bosing yoki +998 XX XXX XX XX ko\'rinishida yozing):', phoneMenu);
    }

    if (state?.step === 'phone') {
      const phone = normalizePhone(text);
      if (!phone) return ctx.reply('Raqam noto\'g\'ri. Masalan: +998 90 123 45 67', phoneMenu);
      return finishEnroll(ctx, state, phone);
    }

    if (text.length > MAX_MESSAGE) {
      return ctx.reply(`Xabar juda uzun. Iltimos, ${MAX_MESSAGE} belgidan qisqaroq yozing.`);
    }

    if (state?.step === 'ask') {
      states.delete(ctx.from.id);
      return forwardQuestion(ctx, text);
    }

    if (text.startsWith('/')) return ctx.reply('Noma\'lum buyruq. /help ni bosing.', mainMenu);

    const result = answer(text);
    if (result.matched) {
      if (!result.courseId) return ctx.reply(result.reply, mainMenu);
      const questionId = String(++questionSeq);
      pendingQuestions.set(questionId, { userId: ctx.from.id, text });
      if (pendingQuestions.size > MAX_REPLY_TARGETS) pendingQuestions.delete(pendingQuestions.keys().next().value);
      return ctx.reply(result.reply, Markup.inlineKeyboard([
        [Markup.button.callback('📝 Shu kursga yozilish', `enroll:${result.courseId}`)],
        [Markup.button.callback('✉️ Savolimni adminga yuborish', `fwd:${questionId}`)],
      ]));
    }
    return forwardQuestion(ctx, text);
  });

  bot.catch((err, ctx) => {
    console.error(`Bot xatoligi (${ctx.updateType}):`, err);
  });

  return { bot, notifyAdmin };
}

module.exports = { createBot, MENU, CANCEL };
