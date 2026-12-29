import { connectDatabase, disconnectDatabase } from '../config/database.ts';
import { logger } from '../config/logger.ts';
import { seedDemoData } from './seedDemoData.ts';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Demo seed script cannot run when NODE_ENV=production.');
    process.exit(1);
  }

  await connectDatabase();
  await seedDemoData();
  logger.info('Demo content seeded successfully (isDemo: true).');
  await disconnectDatabase();
}

main().catch((err) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
