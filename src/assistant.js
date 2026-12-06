const { center, courses, faq, formatPrice } = require('./content');

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[ʻʼ‘’`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const hasAny = (text, words) => words.some((w) => text.includes(w));

function courseLine(c) {
  return `• ${c.name} — ${formatPrice(c.price)}, ${c.duration} (${c.level})`;
}

function courseDetails(c) {
  const lines = [
    `📚 ${c.name}`,
    c.description,
    `⏱ Davomiyligi: ${c.duration}`,
    `📊 Daraja: ${c.level}`,
    `💰 Narxi: ${formatPrice(c.price)}`,
  ];
  if (c.teacher) lines.push(`👨‍🏫 O'qituvchi: ${c.teacher}`);
  return lines.join('\n');
}

const intents = [
  {
    id: 'greeting',
    words: ['salom', 'assalom', 'hello', 'hi ', 'привет', 'здравствуйте'],
    reply: () => `Assalomu alaykum! Men ${center.name} yordamchisiman. Kurslar, narxlar, manzil yoki yozilish haqida so'rang.`,
  },
  {
    id: 'enroll',
    words: ['yozil', "ro'yxat", 'royxat', 'qabul', 'qanday kir', 'записат'],
    reply: () => "Kursga yozilish uchun saytdagi kurs kartasida «Kursga yozilish» tugmasini bosing yoki Telegram botimizda «📝 Kursga yozilish» ni tanlang. Tez orada siz bilan bog'lanamiz.",
  },
  {
    id: 'price',
    words: ['narx', 'qancha', 'pul', "to'lov", 'tolov', 'summa', 'цена', 'стоимость', 'price'],
    reply: () => `💰 Kurs narxlari:\n${courses.map(courseLine).join('\n')}`,
  },
  {
    id: 'address',
    words: ['manzil', 'qayer', 'joylash', 'lokatsiya', 'location', 'адрес', 'xarita', 'mo\'ljal'],
    reply: () => `📍 Manzil: ${center.address}\n🗺 Xarita: ${center.mapUrl}`,
  },
  {
    id: 'hours',
    words: ['ish vaqt', 'soat', 'qachon ochiq', 'ochiq', 'jadval', 'grafik ish', 'время'],
    reply: () => `🕐 Ish vaqti:\n${center.hours.join('\n')}`,
  },
  {
    id: 'contact',
    words: ['telefon', 'raqam', 'aloqa', "bog'lan", 'boglan', 'email', 'pochta', 'телефон', 'контакт'],
    reply: () => `📞 Telefon: ${center.phones.join(', ')}\n📧 Email: ${center.email}\n✈️ Telegram: ${center.telegram}`,
  },
  {
    id: 'online',
    words: ['online', 'onlayn', 'masofa', 'uydan', 'онлайн'],
    reply: () => faq[1].answer,
  },
  {
    id: 'beginner',
    words: ["boshlang'ich", 'boshlangich', 'noldan', 'bilmayman', 'yangi boshl'],
    reply: () => faq[3].answer,
  },
  {
    id: 'career',
    words: ['ish top', 'sertifikat', 'diplom', 'portfolio'],
    reply: () => `${faq[2].answer}`,
  },
  {
    id: 'teachers',
    words: ["o'qituvchi", 'oqituvchi', 'ustoz', 'mentor', 'teacher', 'преподав'],
    reply: () => `👨‍🏫 O'qituvchilarimiz:\n${courses.filter((c) => c.teacher).map((c) => `• ${c.teacher} — ${c.name}`).join('\n')}`,
  },
  {
    id: 'courses',
    words: ['kurs', 'yo\'nalish', 'fan', 'курс'],
    reply: () => `📚 Bizdagi kurslar:\n${courses.map(courseLine).join('\n')}\n\nBatafsil ma'lumot uchun kurs nomini yozing.`,
  },
];

const FALLBACK = "Kechirasiz, bu savolga javob topa olmadim. Savolingizni «Aloqa» bo'limidagi forma orqali yuboring yoki qo'ng'iroq qiling: " + center.phones[0];

const QUICK_REPLIES = ['Kurslar', 'Narxlar', 'Manzil', 'Ish vaqti', 'Qanday yozilaman?'];

function answer(message) {
  const text = normalize(message);
  if (!text) return { matched: false, intent: null, reply: FALLBACK };

  const course = courses.find((c) => text.includes(c.name.toLowerCase())) || courses.find((c) => hasAny(text, c.keywords));
  const intent = intents.find((i) => i.id !== 'greeting' && hasAny(text, i.words)) || intents.find((i) => hasAny(text, i.words));

  if (course && (!intent || ['courses', 'price', 'teachers', 'greeting'].includes(intent.id))) {
    return { matched: true, intent: 'course', courseId: course.id, reply: courseDetails(course) };
  }
  if (intent) return { matched: true, intent: intent.id, reply: intent.reply() };
  return { matched: false, intent: null, reply: FALLBACK };
}

module.exports = { answer, normalize, courseDetails, courseLine, QUICK_REPLIES };
