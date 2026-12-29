import { fileURLToPath } from 'url';
import path from 'path';
import { connectDatabase, disconnectDatabase } from '../config/database.ts';
import { env } from '../config/env.ts';
import { FACILITY_CATALOG } from '../content/facilityCatalog.ts';
import { Facility } from '../models/Facility.ts';

/** Adds the hospital's facilities. Safe to run again: for a facility that already exists, only the supplied stock photo is refreshed. */
export async function setupFacilities() {
  let added = 0;
  for (const [index, item] of FACILITY_CATALOG.entries()) {
    await Facility.updateOne({ slug: item.slug }, { $set: { stockPhoto: item.stockPhoto } });
    const result = await Facility.updateOne(
      { slug: item.slug },
      {
        $setOnInsert: {
          ...item,
          imageIsIllustrative: true,
          displayOrder: index + 1,
          status: 'published',
          isDemo: false,
          verifiedBy: 'Facility list confirmed by the hospital owner',
          verifiedAt: new Date(),
        },
      },
      { upsert: true }
    );
    added += result.upsertedCount;
  }
  return added;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (!env.MONGODB_URI) throw new Error('MONGODB_URI is not set in .env.');
    await connectDatabase();
    console.log(`Facilities published: ${await setupFacilities()} of ${FACILITY_CATALOG.length}. The rest were left as they are.`);
  } catch (err) {
    console.error((err as Error).message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
