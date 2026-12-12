import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { loadUser } from './middleware/auth.js';
import { errorHandler, notFound } from './middleware/error.js';
import apiRoutes from './routes/index.js';
import { IMAGES_DIR } from './utils/files.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      // "blob:" lets the browser preview an image before it is uploaded.
      contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'] } },
    }),
  );
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  if (!env.isProduction) app.use(morgan('dev'));

  // Public images only — payment receipts are served through an authorised route.
  app.use('/uploads/images', express.static(IMAGES_DIR, { maxAge: '7d' }));
  app.use('/uploads', notFound); // missing files (and receipts) are a real 404, never the SPA page

  app.use('/api', loadUser, apiRoutes);
  app.use('/api', notFound);

  // In production the API also serves the built React app.
  if (env.isProduction && fs.existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
