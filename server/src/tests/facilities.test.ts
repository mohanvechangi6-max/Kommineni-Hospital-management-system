import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { Facility } from '../models/Facility.ts';
import { setupFacilities } from '../scripts/setupFacilities.ts';

describe('Facilities', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp();
  const list = async () => (await request(app).get('/api/v1/public/homepage')).body.data.facilities;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(replSet.getUri('kommineni_facilities_test'));
    expect(await setupFacilities()).toBe(8);
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });

  it('publishes the 8 facilities with photos marked as not showing this hospital', async () => {
    const facilities = await list();
    expect(facilities).toHaveLength(8);
    for (const f of facilities) {
      expect(f.photo, f.slug).toMatchObject({ isHospital: false });
      for (const src of [f.photo.src, f.photo.srcSmall]) expect((await sharp(`.${src}`).metadata()).format, src).toBe('webp');
      if (f.photo.src.includes('/departments/') || f.photo.src.includes('/facilities/')) {
        expect(f.photo.credit, f.slug).toBeTruthy();
        expect(f.photo.license, f.slug).toMatch(/^(CC|Public domain|Unsplash License)/);
      }
    }
  });

  it('never overrides a facility that staff edited or switched off', async () => {
    await Facility.updateOne({ slug: 'ambulance' }, { status: 'draft' });
    await Facility.updateOne({ slug: 'icu' }, { 'summary.en': 'Edited by staff' });
    expect(await setupFacilities()).toBe(0);
    const facilities = await list();
    expect(facilities).toHaveLength(7);
    expect(facilities.find((f: any) => f.slug === 'icu').summary.en).toBe('Edited by staff');
  });
});
