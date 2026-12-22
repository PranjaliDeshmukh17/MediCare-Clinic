const { WEEKDAYS } = require('../models');
const SLOT_MINUTES = 30;

const toMinutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

// 690 -> "11:30 AM"
function label(minutes) {
  const h = Math.floor(minutes / 60);
  return `${String(h % 12 || 12).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// Current date and time at the clinic, wherever the server is hosted.
function clinicNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: process.env.CLINIC_TIMEZONE || 'Asia/Kolkata', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: toMinutes(`${parts.hour}:${parts.minute}`) };
}

function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

// All slot labels a doctor offers on a date (booked ones are not removed here).
function slotsFor(doctor, date) {
  const now = clinicNow();
  if (!isRealDate(date) || date < now.date) return [];
  if (!doctor.availableDays.includes(WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()])) return [];
  const slots = [];
  for (let m = toMinutes(doctor.startTime); m + SLOT_MINUTES <= toMinutes(doctor.endTime); m += SLOT_MINUTES) {
    if (date > now.date || m > now.minutes) slots.push(label(m));
  }
  return slots;
}

// Sorts "2026-12-25 09:00 AM" style values correctly.
function sortKey(a) {
  const [, h, m, ap] = a.appointmentTime.match(/(\d+):(\d+) (AM|PM)/);
  return `${a.appointmentDate} ${String((Number(h) % 12) + (ap === 'PM' ? 12 : 0)).padStart(2, '0')}:${m}`;
}

module.exports = { slotsFor, sortKey, isRealDate, clinicNow };
