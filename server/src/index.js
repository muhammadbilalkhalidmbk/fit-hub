import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { startAIScheduler } from './services/ai/scheduler.js';
import { ensureUploadDirs } from './utils/files.js';

async function start() {
  await ensureUploadDirs();
  await connectDB();
  startAIScheduler();

  createApp().listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
