/**
 * Small levelled logger (debug < info < warn < error), the Node.js counterpart of
 * java.util.logging's FINE / INFO / WARNING / SEVERE. Application code logs through
 * this module instead of calling console.* directly.
 *
 * LOG_LEVEL (debug | info | warn | error | silent) controls what is written.
 */

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

const defaultWrite = (level, line) => {
  const stream = LEVELS[level] >= LEVELS.warn ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
};

const formatDetail = (detail) => (detail instanceof Error ? detail.stack || detail.message : String(detail));

/**
 * @param {string} scope short component name shown in every line, e.g. "orders"
 * @param {{ level?: string, write?: (level: string, line: string) => void, now?: () => Date }} [options]
 */
export function createLogger(scope, { level = process.env.LOG_LEVEL || 'info', write = defaultWrite, now = () => new Date() } = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;

  const log = (name, message, detail) => {
    if (LEVELS[name] < threshold) return;
    const suffix = detail === undefined ? '' : ` | ${formatDetail(detail)}`;
    write(name, `${now().toISOString()} ${name.toUpperCase()} [${scope}] ${message}${suffix}`);
  };

  return {
    debug: (message, detail) => log('debug', message, detail),
    info: (message, detail) => log('info', message, detail),
    warn: (message, detail) => log('warn', message, detail),
    error: (message, detail) => log('error', message, detail),
  };
}
