import { ensures, requires } from './contracts.js';

/** Day keys are local calendar dates in "YYYY-MM-DD" form (server time zone). */

export function dayKey(date = new Date()) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const todayKey = () => dayKey();

/** Midnight at the start of today (server time zone). */
export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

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

/** Adds calendar months without spilling over: 31 Jan + 1 month is the end of February. */
export function addMonths(date, months) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

/**
 * When a membership that starts on `start` and lasts `months` months ends.
 * Precondition: `months` is a whole number of at least 1.
 * Postcondition: the end date is after the start date.
 */
export function membershipEnd(start, months) {
  requires(Number.isInteger(months) && months >= 1, 'a membership lasts a whole number of months (at least 1)');
  const end = addMonths(start, months);
  ensures(end > start, 'a membership must end after it starts');
  return end;
}
