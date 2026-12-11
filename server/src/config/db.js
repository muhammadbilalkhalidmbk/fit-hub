import mongoose from 'mongoose';
import { env } from './env.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('db');

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  log.info(`MongoDB connected: ${mongoose.connection.name}`);
}
