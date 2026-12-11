import { createDailyFollowUps } from '../fitness/followUps.js';
import { createLogger } from '../../utils/logger.js';

const log = createLogger('ai-scheduler');

const CHECK_EVERY_MS = 60 * 60 * 1000; // hourly
const FIRST_HOUR = 6; // follow-ups appear from 6 AM server time

/** Background job: creates each member's daily follow-up once per day. */
export function startAIScheduler() {
  const run = async () => {
    if (new Date().getHours() < FIRST_HOUR) return;
    try {
      const created = await createDailyFollowUps();
      if (created) log.info(`created ${created} daily follow-up(s)`);
    } catch (err) {
      log.error('daily follow-ups failed', err);
    }
  };
  run();
  const timer = setInterval(run, CHECK_EVERY_MS);
  timer.unref(); // never keeps the process alive on its own
}
