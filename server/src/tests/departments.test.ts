import fs from 'fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { DEPARTMENT_CATALOG } from '../content/departmentCatalog.ts';
import { DEPARTMENT_PHOTOS } from '../content/departmentPhotos.ts';
import { Department } from '../models/Department.ts';
import { User } from '../models/User.ts';
import { setupDepartments } from '../scripts/setupDepartments.ts';

const API = '/api/v1';
const l = (en: string) => ({ en, te: '' });

describe('Departments', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp({ authRateLimitMax: 100 });
  let admin: ReturnType<typeof request.agent>, desk: typeof admin;
  const list = async () => (await request(app).get(`${API}/public/homepage`)).body.data;
  const bySlug = async (slug: string) => (await list()).departments.find((d: any) => d.slug === slug);

  async function signUp(phone: string, role: string) {
    const agent = request.agent(app);
    await agent.post(`${API}/auth/register`).send({ fullName: 'Test Person', phone, password: 'password-1', consentAcknowledged: true });
    await User.updateOne({ phone: `+91${phone}` }, { role });
    return agent;
  }

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(replSet.getUri('kommineni_departments_test'));
    [admin, desk] = await Promise.all([signUp('9200000001', 'hospital_admin'), signUp('9200000002', 'receptionist')]);
    const text = { en: 'Template department awaiting', te: 'x' };
    await Department.create({ slug: 'cardiology', code: 'CARD', name: text, shortDescription: text, overview: text });
    expect(await setupDepartments()).toBe(27);
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });

  it('gives each of the 27 departments its own licensed photo that exists on disk', async () => {
    expect(DEPARTMENT_CATALOG).toHaveLength(27);
    const { departments } = await list();
    expect(departments).toHaveLength(27);
    expect(new Set(departments.map((d: any) => d.photo.src)).size).toBe(27);
    expect(new Set(departments.map((d: any) => d.photo.sourceUrl)).size).toBe(27);
    for (const d of departments) {
      expect(d.photo, d.slug).toMatchObject({ isHospital: false, license: expect.stringMatching(/^(CC|Public domain|Unsplash License)/) });
      expect(d.photo.alt.en.length, d.slug).toBeGreaterThan(15);
      expect(d.photo.credit, d.slug).toBeTruthy();
      for (const [src, width] of [[d.photo.src, 1280], [d.photo.srcSmall, 640]] as const) {
        const meta = await sharp(`.${src}`).metadata();
        expect([meta.width, meta.height], src).toEqual([width, (width * 9) / 16]);
        expect(fs.statSync(`.${src}`).size, src).toBeLessThan(300_000);
      }
    }
    expect(Object.keys(DEPARTMENT_PHOTOS).sort()).toEqual(DEPARTMENT_CATALOG.map((d) => d.slug).sort());
  });

  it('switches departments and their doctors off and on, and setup never overrides that', async () => {
    const urology = await bySlug('urology');
    const doctor = await admin.post(`${API}/admin/doctors`).send({ name: l('Dr Test'), department: urology._id, designation: l('Urologist'), status: 'published' });
    const schedule = { days: [0, 1, 2, 3, 4, 5, 6], sessions: [{ start: '09:00', end: '10:00' }], slotMinutes: 15, consultationTypes: ['in_person'] };
    await admin.put(`${API}/admin/schedules/${doctor.body.data._id}`).send(schedule);
    const calendar = () => request(app).get(`${API}/public/doctors/${doctor.body.data._id}/calendar`);
    expect((await calendar()).status).toBe(200);

    const set = (who: typeof admin, status: string) => who.patch(`${API}/admin/departments/${urology._id}/status`).send({ status });
    expect((await set(desk, 'draft')).status).toBe(403);
    expect((await set(admin, 'draft')).status).toBe(200);
    expect(await setupDepartments()).toBe(0);
    const off = await list();
    expect(off.departments).toHaveLength(26);
    expect(off.doctors).toEqual([]);
    expect(off.settings.servicesStatus.onlineBookingOpen).toBe(false);
    expect((await calendar()).status).toBe(404);
    expect((await set(admin, 'published')).status).toBe(200);
    expect((await list()).doctors).toHaveLength(1);
    expect((await calendar()).status).toBe(200);
  });

  it('lets only administrators replace a photo, cleans the file, and can go back', async () => {
    const { _id, photo: stock } = await bySlug('ent');
    const details = 'altEn=Our%20ENT%20clinic%20room&isHospital=true&permission=true';
    const image = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: '#0F766E' } })
      .withExif({ IFD3: { GPSLatitude: '16/1 5/1 0/1' } }).jpeg().toBuffer();
    const put = (who: typeof admin, body: Buffer, qs = details) =>
      who.put(`${API}/admin/departments/${_id}/photo?${qs}`).set('Content-Type', 'image/jpeg').send(body);

    expect((await put(desk, image)).status).toBe(403);
    expect((await put(admin, Buffer.from('<svg onload=alert(1)>'))).body.error.code).toBe('INVALID_FILE');
    const tiny = await sharp({ create: { width: 300, height: 200, channels: 3, background: 'red' } }).jpeg().toBuffer();
    expect((await put(admin, tiny)).status).toBe(400);
    expect((await put(admin, image, details.replace('permission=true', 'permission=false'))).status).toBe(400);
    expect((await put(admin, image)).status).toBe(200);

    const { photo } = await bySlug('ent');
    expect(photo).toMatchObject({ isHospital: true, alt: { en: 'Our ENT clinic room' }, license: null });
    const file = await request(app).get(photo.src);
    expect(file.headers['content-type']).toBe('image/webp');
    const meta = await sharp(file.body).metadata();
    expect([meta.width, meta.height, meta.exif]).toEqual([1280, 720, undefined]);

    await admin.patch(`${API}/admin/departments/${_id}/status`).send({ status: 'draft' });
    expect((await request(app).get(photo.src)).status).toBe(404);
    expect((await admin.get(`${API}/admin/departments/${_id}/photo`)).status).toBe(200);
    await admin.patch(`${API}/admin/departments/${_id}/status`).send({ status: 'published' });

    expect((await admin.delete(`${API}/admin/departments/${_id}/photo`)).status).toBe(200);
    expect((await bySlug('ent')).photo).toEqual(stock);
  });
});
