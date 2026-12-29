import mongoose from 'mongoose';
import type { MongoMemoryReplSet } from 'mongodb-memory-server';
import { env } from './env.ts';
import { logger } from './logger.ts';

let memoryReplSet: MongoMemoryReplSet | null = null;

export interface DatabaseConnectionResult {
  uri: string;
  mode: 'external' | 'memory-replica-set';
}

export async function connectDatabase(overrideUri?: string): Promise<DatabaseConnectionResult> {
  if (mongoose.connection.readyState === 1) {
    return {
      uri: overrideUri || env.MONGODB_URI || 'memory',
      mode: memoryReplSet ? 'memory-replica-set' : 'external',
    };
  }

  const configuredUri = (overrideUri ?? env.MONGODB_URI).trim();

  if (configuredUri) {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 10_000,
    });
    logger.info({ mode: 'external' }, 'Connected to MongoDB');
    return { uri: configuredUri, mode: 'external' };
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('Cannot start in-memory MongoDB in production. Set MONGODB_URI.');
  }

  const { MongoMemoryReplSet: ReplSetClass } = await import('mongodb-memory-server');
  memoryReplSet = await ReplSetClass.create({
    replSet: {
      count: 1,
      storageEngine: 'wiredTiger',
    },
  });

  const memUri = memoryReplSet.getUri('kommineni_hospital');
  await mongoose.connect(memUri);
  logger.info(
    { mode: 'memory-replica-set' },
    'Connected to local in-memory MongoDB replica set (MONGODB_URI not configured)'
  );
  return { uri: memUri, mode: 'memory-replica-set' };
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryReplSet) {
    await memoryReplSet.stop();
    memoryReplSet = null;
  }
}

export function isDatabaseReady(): boolean {
  return mongoose.connection.readyState === 1;
}
