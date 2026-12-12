import { createDailyFollowUps } from '../fitness/followUps.js';

const CHECK_EVERY_MS = 60 * 60 * 1000; // hourly
const FIRST_HOUR = 6; // follow-ups appear from 6 AM server time

/** Background job: creates each member's daily follow-up once per day. */
export function startAIScheduler() {
  const run = async () => {
    if (new Date().getHours() < FIRST_HOUR) return;
    try {
      const created = await createDailyFollowUps();
      if (created) console.log(`[ai-scheduler] created ${created} daily follow-up(s)`);
    } catch (err) {
      console.error('[ai-scheduler] daily follow-ups failed:', err.message);
    }
  };
  run();
  const timer = setInterval(run, CHECK_EVERY_MS);
  timer.unref(); // never keeps the process alive on its own
}
