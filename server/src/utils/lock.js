import { createLogger } from './logger.js';

const log = createLogger('lock');
const queues = new Map();

/**
 * Runs `task` after any earlier task with the same key has finished, so a
 * "check, then create" sequence can't be interleaved by a second request.
 * The lock lives in memory: it covers a single server process.
 */
export async function withLock(key, task) {
  const previous = queues.get(key) ?? Promise.resolve();
  const current = previous.catch((err) => log.debug('earlier task failed; running the next one', err.message)).then(task);
  queues.set(key, current);
  try {
    return await current;
  } finally {
    if (queues.get(key) === current) queues.delete(key);
  }
}
