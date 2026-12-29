import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { UserPhoto } from '../models/UserPhoto.ts';

const API = '/api/v1';
const picture = (size: number) =>
  sharp({ create: { width: size, height: size + 100, channels: 3, background: '#0F766E' } })
    .withExif({ IFD3: { GPSLatitude: '16/1 5/1 0/1' } }).jpeg().toBuffer();

describe('Profile photo', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp({ authRateLimitMax: 100 });
  let first: ReturnType<typeof request.agent>, second: typeof first;
  const signUp = async (phone: string) => {
    const agent = request.agent(app);
    const res = await agent.post(`${API}/auth/register`).send({ fullName: 'Test Person', phone, password: 'password-1', consentAcknowledged: true });
    expect(res.body.data.user.photoUrl).toBeNull();
    return agent;
  };
  const put = (who: typeof first, body: Buffer, type = 'image/jpeg') => who.put(`${API}/me/photo`).set('Content-Type', type).send(body);

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(replSet.getUri('kommineni_profile_photo_test'));
    [first, second] = await Promise.all([signUp('9300000001'), signUp('9300000002')]);
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });

  it('saves a cleaned square photo that only its owner can open, and removes it', async () => {
    const saved = await put(first, await picture(600));
    expect(saved.status).toBe(200);
    const url = saved.body.data.user.photoUrl;
    expect((await first.get(`${API}/auth/me`)).body.data.user.photoUrl).toBe(url);

    const file = await first.get(url);
    expect(file.headers['content-type']).toBe('image/webp');
    expect(file.headers['cache-control']).toContain('no-store');
    const meta = await sharp(file.body).metadata();
    expect([meta.width, meta.height, meta.exif]).toEqual([400, 400, undefined]);

    expect((await second.get(url)).status).toBe(404);
    expect((await request(app).get(url)).status).toBe(401);

    expect((await put(first, await picture(700))).status).toBe(200);
    expect(await UserPhoto.countDocuments()).toBe(1);
    expect((await first.delete(`${API}/me/photo`)).body.data.user.photoUrl).toBeNull();
    expect((await first.get(url)).status).toBe(404);
  });

  it('refuses files that are not usable photos, signed-out people and other websites', async () => {
    const good = await picture(600);
    for (const res of [await put(first, Buffer.from('<svg onload=alert(1)>')), await put(first, await picture(120)), await put(first, good, 'text/html')]) {
      expect(res.body.error.code).toBe('INVALID_FILE');
    }
    expect((await request(app).put(`${API}/me/photo`).set('Content-Type', 'image/jpeg').send(good)).status).toBe(401);
    expect((await first.put(`${API}/me/photo`).set('Origin', 'https://evil.example').set('Content-Type', 'image/jpeg').send(good)).status).toBe(403);
    expect(await UserPhoto.countDocuments()).toBe(0);
  });
});
