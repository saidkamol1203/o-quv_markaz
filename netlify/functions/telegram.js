exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ ok: false, message: 'Faqat POST talab qilinadi' }) };
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || '5448706143';

  if (!token) {
    return { statusCode: 500, headers, body: JSON.stringify({ ok: false, message: 'Netlify Telegram bot tokeni sozlanmagan' }) };
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch (error) {
    return { statusCode: 400, headers, body: JSON.stringify({ ok: false, message: 'Noto‘g‘ri JSON ma’lumot' }) };
  }

  const time = new Date().toLocaleString('uz-UZ');
  const text = data.type === 'enrollment'
    ? `🎓 YANGI KURSGA YOZILISH\n\n📚 Kurs: ${data.course || '-'}\n👤 Ism: ${data.name || '-'}\n📞 Telefon: ${data.phone || '-'}\n⏰ Vaqt: ${time}`
    : `📩 YANGI XABAR\n\n👤 Ism: ${data.name || '-'}\n📧 Email: ${data.email || '-'}\n📞 Telefon: ${data.phone || '-'}\n📝 Mavzu: ${data.subject || '-'}\n💬 Xabar: ${data.message || '-'}\n⏰ Vaqt: ${time}`;

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text })
    });

    const resultText = await response.text();
    let result = {};
    try { result = JSON.parse(resultText); } catch (_) {}

    if (!response.ok || !result.ok) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ ok: false, message: result.description || `Telegram HTTP ${response.status}` })
      };
    }

    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  } catch (error) {
    return { statusCode: 502, headers, body: JSON.stringify({ ok: false, message: 'Telegram bilan aloqa xatosi' }) };
  }
};
