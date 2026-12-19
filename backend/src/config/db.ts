import mongoose from 'mongoose';
import { logger } from './logger';
import { isTest } from './env';

export async function connectDatabase(uri: string): Promise<void> {
  mongoose.set('strictQuery', true);
  mongoose.connection.on('error', (error) => logger.error('MongoDB connection error', error));
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB disconnected'));
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
    autoIndex: !isTest,
  });
  logger.info('MongoDB connected', { database: mongoose.connection.name });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export async function dropTestDatabase(): Promise<void> {
  if (!isTest) throw new Error('Refusing to drop a database outside the test environment');
  await mongoose.connection.dropDatabase();
}
