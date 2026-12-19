import mongoose from 'mongoose';
import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { startReminderJob } from './jobs/reminder.job';

async function main(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`);
  });
  const stopReminderJob = startReminderJob();

  const shutdown = (signal: string) => {
    logger.info(`Received ${signal}, shutting down`);
    stopReminderJob();
    server.close(() => {
      void mongoose.disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  logger.error('Failed to start API', error);
  process.exit(1);
});
