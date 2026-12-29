import path from 'path';
import fs from 'fs';
import express from 'express';
import { env } from './server/src/config/env.ts';
import { logger } from './server/src/config/logger.ts';
import { connectDatabase, disconnectDatabase } from './server/src/config/database.ts';
import { startRealtime } from './server/src/realtime.ts';
import { startReminders } from './server/src/services/reminderService.ts';
import { createExpressApp } from './server/src/app.ts';
import { seedDemoData } from './server/src/scripts/seedDemoData.ts';

async function startServer() {
  const dbInfo = await connectDatabase();

  if (env.NODE_ENV !== 'production' && env.AUTO_SEED_DEMO) {
    await seedDemoData();
    logger.info({ dbMode: dbInfo.mode }, 'Development demo seed verified');
  }

  const app = createExpressApp();

  if (env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, dbMode: dbInfo.mode },
      `Kommineni Super Speciality Hospital server listening on port ${env.PORT}`
    );
  });

  const io = startRealtime(server);
  const stopReminders = startReminders();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    // Also closes the HTTP server's open sockets, which would otherwise delay shutdown.
    stopReminders();
    io.disconnectSockets(true);
    server.close(async () => {
      try {
        await disconnectDatabase();
        logger.info('Database disconnected cleanly');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'Error during database disconnect');
        process.exit(1);
      }
    });
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.fatal({ err }, 'Server failed to start');
  process.exit(1);
});
