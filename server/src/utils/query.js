/** Builds a safe, case-insensitive "contains" regex from user input. */
export function containsRegex(value) {
  const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

/** Returns the query-string value only if it is a non-empty string. */
export function queryString(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}
