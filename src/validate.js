const { findCourse } = require('./content');

const PHONE_RE = /^\+?998[\s-]?\(?\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}$/;
const MAX_MESSAGE = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function normalizePhone(value) {
  const raw = clean(value, 30);
  if (!PHONE_RE.test(raw)) return null;
  const digits = raw.replace(/\D/g, '');
  return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
}

function validateEnrollment(body = {}) {
  const errors = {};
  const course = findCourse(body.course);
  const name = clean(body.name, 60);
  const surname = clean(body.surname, 60);
  const phone = normalizePhone(body.phone);

  if (!course) errors.course = "Kurs topilmadi";
  if (name.length < 2) errors.name = 'Ismni kiriting';
  if (surname.length < 2) errors.surname = 'Familiyani kiriting';
  if (!phone) errors.phone = "Telefon raqami noto'g'ri (+998 XX XXX XX XX)";

  if (Object.keys(errors).length) return { errors };
  return { value: { course: course.name, name, surname, phone } };
}

function validateContact(body = {}) {
  const errors = {};
  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const subject = clean(body.subject, 120);
  const message = clean(body.message, Infinity);
  const phone = normalizePhone(body.phone);

  if (name.length < 2) errors.name = 'Ismni kiriting';
  if (email && !EMAIL_RE.test(email)) errors.email = "Email noto'g'ri";
  if (!phone) errors.phone = "Telefon raqami noto'g'ri (+998 XX XXX XX XX)";
  if (message.length < 3) errors.message = 'Xabar matnini kiriting';
  else if (message.length > MAX_MESSAGE) errors.message = `Xabar ${MAX_MESSAGE} belgidan oshmasin`;

  if (Object.keys(errors).length) return { errors };
  return { value: { name, email, phone, subject, message } };
}

module.exports = { validateEnrollment, validateContact, normalizePhone, MAX_MESSAGE };
