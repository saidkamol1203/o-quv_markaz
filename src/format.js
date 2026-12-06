function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SOURCE_LABELS = { site: '🌐 Sayt', bot: '🤖 Telegram bot' };

function formatTime(iso) {
  return new Date(iso).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' });
}

function formatEnrollment(r) {
  const lines = [
    '📚 <b>Yangi ariza: kursga yozilish</b>',
    '',
    `🔹 Kurs: <b>${escapeHtml(r.course)}</b>`,
    `👤 Ism: <b>${escapeHtml(r.name)}</b>`,
  ];
  if (r.surname) lines.push(`👤 Familiya: <b>${escapeHtml(r.surname)}</b>`);
  lines.push(`📞 Telefon: <b>${escapeHtml(r.phone)}</b>`);
  if (r.username) lines.push(`✈️ Telegram: @${escapeHtml(r.username)}`);
  if (r.chatId) lines.push(`🆔 Chat: <code>${Number(r.chatId)}</code>`);
  lines.push(`📍 Manba: ${SOURCE_LABELS[r.source] || escapeHtml(r.source)}`);
  lines.push(`🕐 Vaqt: ${formatTime(r.createdAt)}`);
  return lines.join('\n');
}

function formatContact(r) {
  const lines = ["✉️ <b>Yangi xabar</b>", '', `👤 Ism: <b>${escapeHtml(r.name)}</b>`];
  if (r.phone) lines.push(`📞 Telefon: <b>${escapeHtml(r.phone)}</b>`);
  if (r.email) lines.push(`📧 Email: ${escapeHtml(r.email)}`);
  if (r.username) lines.push(`✈️ Telegram: @${escapeHtml(r.username)}`);
  if (r.subject) lines.push(`📝 Mavzu: <b>${escapeHtml(r.subject)}</b>`);
  lines.push(`💬 Xabar:\n${escapeHtml(r.message)}`);
  if (r.chatId) lines.push(`🆔 Chat: <code>${Number(r.chatId)}</code>`);
  lines.push(`📍 Manba: ${SOURCE_LABELS[r.source] || escapeHtml(r.source)}`);
  lines.push(`🕐 Vaqt: ${formatTime(r.createdAt)}`);
  if (r.source === 'bot') lines.push('', "<i>Javob berish uchun shu xabarga reply qiling.</i>");
  return lines.join('\n');
}

function formatRecordShort(r, index) {
  const head = `${index + 1}. ${formatTime(r.createdAt)} — ${SOURCE_LABELS[r.source] || r.source}`;
  if (r.type === 'enrollment') {
    return `${head}\n   📚 ${escapeHtml(r.course)}\n   👤 ${escapeHtml([r.name, r.surname].filter(Boolean).join(' '))}, 📞 ${escapeHtml(r.phone)}`;
  }
  const preview = r.message.length > 80 ? `${r.message.slice(0, 80)}…` : r.message;
  return `${head}\n   ✉️ ${escapeHtml(r.name)}${r.phone ? `, 📞 ${escapeHtml(r.phone)}` : ''}\n   ${escapeHtml(preview)}`;
}

module.exports = { escapeHtml, formatEnrollment, formatContact, formatRecordShort };
