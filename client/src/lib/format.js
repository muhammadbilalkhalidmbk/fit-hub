const LOCALE = 'en-PK';

export const formatPKR = (amount) => `PKR ${Math.round(amount ?? 0).toLocaleString(LOCALE)}`;

/** 1,284 / 12.9K / 4.2M — for stat tiles and chart axes. */
export const formatCompact = (value) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value ?? 0);

/** "YYYY-MM-DD" day keys are calendar dates: parse them as local midnight, not UTC (which can shift the day). */
const toDate = (date) => (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00`) : new Date(date));

export const formatDate = (date) =>
  date ? toDate(date).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export const formatDateTime = (date) =>
  new Date(date).toLocaleString(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

/** "2026-07" -> "Jul" */
export const formatMonth = (key) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString(LOCALE, { month: 'short' });

/** Value for <input type="datetime-local"> (local time, minutes precision). */
export function toDateTimeLocal(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export const pluralize = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const shortId = (id = '') => `#${id.slice(-6).toUpperCase()}`;
