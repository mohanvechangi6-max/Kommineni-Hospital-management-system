import { fileURLToPath } from 'url';
import path from 'path';
import { connectDatabase, disconnectDatabase } from '../config/database.ts';
import { env } from '../config/env.ts';
import { DEPARTMENT_CATALOG } from '../content/departmentCatalog.ts';
import { DEPARTMENT_PHOTOS } from '../content/departmentPhotos.ts';
import { Department } from '../models/Department.ts';

/**
 * Adds the hospital's departments. Safe to run again: departments an administrator has already
 * verified or switched off keep their text and status; only the supplied stock photo is refreshed.
 */
export async function setupDepartments() {
  let added = 0;
  for (const [index, item] of DEPARTMENT_CATALOG.entries()) {
    const stockPhoto = DEPARTMENT_PHOTOS[item.slug];
    await Department.updateOne({ slug: item.slug }, { $set: { stockPhoto } });
    // Unverified records with this slug are empty templates, never something staff has published.
    const result = await Department.updateOne(
      { slug: item.slug, verifiedAt: null, updatedBy: null },
      {
        $set: {
          ...item,
          stockPhoto,
          displayOrder: index + 1,
          status: 'published',
          isDemo: false,
          verifiedBy: 'Department list supplied by the hospital owner',
          verifiedAt: new Date(),
        },
      }
    );
    if (result.matchedCount) added++;
    else if (!(await Department.exists({ slug: item.slug }))) {
      await Department.create({
        ...item,
        stockPhoto,
        displayOrder: index + 1,
        status: 'published',
        verifiedBy: 'Department list supplied by the hospital owner',
        verifiedAt: new Date(),
      });
      added++;
    }
  }
  return added;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (!env.MONGODB_URI) throw new Error('MONGODB_URI is not set in .env.');
    await connectDatabase();
    console.log(`Departments published: ${await setupDepartments()} of ${DEPARTMENT_CATALOG.length}. The rest were left as they are.`);
  } catch (err) {
    console.error((err as Error).message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
