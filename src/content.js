const center = {
  name: "O'quv Markaz",
  address: "Toshkent shahar, Chilonzor tumani, O'quv Markaz binosi, 2-qavat",
  mapUrl: 'https://maps.google.com/maps?q=Toshkent+shahar+Chilonzor+tumani+Oquv+Markaz',
  phones: ['+998 90 123 45 67', '+998 71 234 56 78'],
  email: 'info@oquvmarkaz.uz',
  telegram: '@oquvmarkaz_uz',
  hours: ['Dushanba - Juma: 08:00 - 18:00', 'Shanba: 09:00 - 15:00', 'Yakshanba: Dam olish'],
};

const courses = [
  {
    id: 'web',
    name: 'Web Dasturlash',
    description: "HTML, CSS, JavaScript va React texnologiyalari bilan zamonaviy veb-saytlar yarating. To'liq full-stack dasturlash kursi.",
    duration: '6 oy',
    level: "O'rta",
    price: 2500000,
    teacher: 'Aziz Karimov',
    keywords: ['web', 'veb', 'sayt', 'html', 'css', 'javascript', 'react', 'frontend', 'full-stack'],
  },
  {
    id: 'python',
    name: 'Python Dasturlash',
    description: "Python dasturlash tilini o'rganing va ma'lumotlar tahlili, AI, machine learning sohalarida ishlang.",
    duration: '5 oy',
    level: "Boshlang'ich",
    price: 2200000,
    teacher: 'Malika Toshmatova',
    keywords: ['python', 'piton', 'ai', 'machine learning', "sun'iy intellekt"],
  },
  {
    id: 'design',
    name: 'Grafik Dizayn',
    description: 'Photoshop, Illustrator va Figma yordamida professional dizaynlar yarating. UI/UX dizayn asoslari.',
    duration: '4 oy',
    level: "Boshlang'ich",
    price: 1800000,
    teacher: 'Javlon Rahimov',
    keywords: ['dizayn', 'design', 'grafik', 'photoshop', 'figma', 'illustrator', 'ui', 'ux'],
  },
  {
    id: 'marketing',
    name: 'Digital Marketing',
    description: "Google Ads, Facebook Marketing, SEO va SMM texnikalarini o'rganing. Marketing strategiyalarini yarating.",
    duration: '3 oy',
    level: "O'rta",
    price: 2000000,
    teacher: 'Dilnoza Usmanova',
    keywords: ['marketing', 'smm', 'seo', 'reklama', 'target'],
  },
  {
    id: 'english',
    name: 'Ingliz Tili',
    description: "IELTS va TOEFL tayyorlash, ish uchun ingliz tili va muloqot. Professional o'qituvchilar bilan.",
    duration: '6 oy',
    level: 'Barcha',
    price: 1500000,
    keywords: ['ingliz', 'english', 'ielts', 'toefl', 'til'],
  },
  {
    id: 'business',
    name: 'Biznes Boshqaruvi',
    description: 'Startup yaratish, loyiha boshqaruvi va moliya asoslari. Muvaffaqiyatli biznes yuritish.',
    duration: '4 oy',
    level: 'Yuqori',
    price: 2300000,
    keywords: ['biznes', 'business', 'startup', 'menejment', 'boshqaruv', 'moliya'],
  },
];

const faq = [
  {
    question: 'Kursga yozilish qancha vaqt oladi?',
    answer: "Yozilish uchun 5-10 minut vaqt yetarli. Saytdagi formani to'ldiring yoki Telegram botimiz orqali yoziling.",
  },
  {
    question: "Kurslar online ham bo'ladimi?",
    answer: "Ha, ko'p kurslar online va offline formatlarda olib boriladi. Sizga eng qulay usulni tanlash imkoniyati bor.",
  },
  {
    question: 'Kurs tugagandan keyin yordam berasizmi?',
    answer: "Albatta. Biz portfolio, ish topish va kelajakdagi o'quv yo'lingiz bo'yicha ham yordam beramiz.",
  },
  {
    question: "Boshlang'ich darajadagi odam ham qila oladimi?",
    answer: "Ha, kurslar boshlang'ichdan professional darajagacha bo'lgan talabalar uchun mo'ljallangan.",
  },
];

function formatPrice(price) {
  return `${price.toLocaleString('en-US')} so'm`;
}

function findCourse(idOrName) {
  if (typeof idOrName !== 'string' || !idOrName) return undefined;
  const value = idOrName.trim().toLowerCase();
  return courses.find((c) => c.id === value || c.name.toLowerCase() === value);
}

module.exports = { center, courses, faq, formatPrice, findCourse };
