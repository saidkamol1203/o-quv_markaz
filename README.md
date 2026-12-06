# 🎓 O'quv Markaz — sayt va Telegram bot

O'quv markaz uchun veb-sayt (`public/index.html`) va Telegram bot. Ikkalasi bitta Node.js serverda ishlaydi.

## Imkoniyatlar

**Sayt**
- Kurslar, o'qituvchilar, savol-javob, aloqa bo'limlari, kun/tun rejimi.
- «Kursga yozilish» va «Xabar yuborish» formalari arizani serverga yuboradi, server esa adminning Telegramiga yuboradi.
- Pastki chap burchakda **«Savol berish»** yordamchisi: kurslar, narxlar, manzil, ish vaqti haqidagi savollarga javob beradi.

**Telegram bot**
- 📚 Kurslar ro'yxati va har bir kurs haqida batafsil ma'lumot.
- 📝 Bot ichida kursga yozilish: ism → telefon (tugma orqali ham) → ariza adminga keladi.
- ℹ️ Biz haqimizda, 📞 Aloqa (xarita havolasi bilan), ❓ Savol-javob.
- ✉️ Savol yuborish: savol adminga keladi. Admin shu xabarga **reply** qilsa, javob foydalanuvchiga boradi.
- Erkin yozilgan savollarga avtomatik javob beradi, tushunmasa adminga yuboradi.
- Admin buyruqlari (faqat `ADMIN_CHAT_ID` chatida): `/arizalar`, `/xabarlar`, `/statistika`.
- `/id`: chat ID ni ko'rsatadi (sozlash uchun kerak).
- Saytdan to'g'ridan-to'g'ri kursga yozilish havolasi: `https://t.me/<bot>?start=enroll_python`.
  Kurs kodlari: `web`, `python`, `design`, `marketing`, `english`, `business`.

## Sozlash (bir marta)

1. **Bot yaratish:** Telegram'da [@BotFather](https://t.me/BotFather) → `/newbot` (yoki eski botingiz uchun `/token`). Tokenni nusxalab oling.
2. **Admin chat ID:** serverni ishga tushiring, botga `/id` yozing va chiqqan raqamni oling.
   Arizalar guruhga kelishi kerak bo'lsa, botni guruhga qo'shing va guruhda `/id` yozing.
3. `.env.example` faylini `.env` nomi bilan nusxalang va to'ldiring:
   ```
   BOT_TOKEN=123456:ABC...
   ADMIN_CHAT_ID=123456789
   ```
   ⚠️ Tokenni hech qachon `index.html` ga yoki GitHub'ga yozmang. `.env` fayli `.gitignore` da.

## Kompyuterda ishga tushirish

[Node.js](https://nodejs.org/) 18+ kerak.

```bash
npm install
npm start
```

Windows'da `start.bat` ni ikki marta bosish kifoya. Sayt manzili: http://localhost:5000

> `index.html` ni to'g'ridan-to'g'ri (fayl sifatida) ochsangiz, sayt ko'rinadi, lekin formalar va yordamchi ishlamaydi. Ular uchun server kerak.

## Internetga joylash (Render, bepul)

1. [render.com](https://render.com) da GitHub orqali ro'yxatdan o'ting.
2. **New → Blueprint** → shu repozitoriyani tanlang (`render.yaml` avtomatik o'qiladi).
3. `BOT_TOKEN` va `ADMIN_CHAT_ID` qiymatlarini kiriting → **Apply**.
4. Bir necha daqiqada sayt `https://oquv-markaz.onrender.com` kabi manzilda ochiladi.

Render'da bot avtomatik **webhook** rejimida ishlaydi (`RENDER_EXTERNAL_URL` orqali), shuning uchun bepul tarifda server uxlab qolsa ham Telegram xabari uni uyg'otadi.
Boshqa hostingda webhook uchun `PUBLIC_URL=https://sizning-saytingiz.uz` ni kiriting; ko'rsatilmasa bot polling rejimida ishlaydi.

Arizalar `data/applications.json` ga ham saqlanadi, lekin Render bepul tarifida bu fayl qayta ishga tushganda o'chadi. Asosiy nusxa adminning Telegramida qoladi.

## Tuzilma

```
public/index.html   sayt
server.js           server + botni ishga tushirish
src/app.js          API: /api/enroll, /api/contact, /api/chat, /api/config, /api/courses
src/bot.js          Telegram bot
src/content.js      kurslar, aloqa ma'lumotlari, savol-javoblar (bot va yordamchi shu yerdan oladi)
src/assistant.js    savollarga avtomatik javob
test/               testlar (npm test)
```

Kurs narxi yoki aloqa ma'lumotlari o'zgarsa, `src/content.js` va `public/index.html` ni birga yangilang.
