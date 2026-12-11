import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startAIScheduler } from './services/ai/scheduler.js';
import { ensureUploadDirs } from './utils/files.js';
import { createLogger } from './utils/logger.js';

const log = createLogger('server');

async function start() {
  await ensureUploadDirs();
  await connectDB();
  startAIScheduler();

  createApp().listen(env.port, () => {
    log.info(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  log.error('Failed to start server', err);
  process.exit(1);
});
