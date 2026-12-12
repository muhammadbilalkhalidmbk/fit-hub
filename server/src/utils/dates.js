/** Day keys are local calendar dates in "YYYY-MM-DD" form (server time zone). */

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const todayKey = () => dayKey();

/** "2026-12-09" + n days */
export function addDays(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

/** All day keys from `start` (inclusive), `count` days long. */
export function dayRange(start, count) {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

/** Monday of the week containing `key`. */
export function weekStart(key = todayKey()) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const offset = (date.getDay() + 6) % 7; // Monday = 0
  return dayKey(new Date(y, m - 1, d - offset));
}

export const isDayKey = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
