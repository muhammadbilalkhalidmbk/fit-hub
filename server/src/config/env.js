import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const isProduction = process.env.NODE_ENV === 'production';

// "Today" (check-ins, food logs, daily limits) follows this time zone, wherever the server is hosted.
process.env.TZ = process.env.APP_TIMEZONE || 'Asia/Karachi';

const PLACEHOLDER_SECRET = 'replace-with-a-long-random-string';

if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET === PLACEHOLDER_SECRET)) {
  throw new Error('JWT_SECRET must be set to your own long random string in production');
}

/** Central, typed access to environment variables (with sensible dev defaults). */
export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fithub',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
