import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { Session } from '../models/Session.ts';
import { User } from '../models/User.ts';
import { normalizePhone } from '../validators/authValidators.ts';

const BASE = '/api/v1/auth';
const patient = {
  fullName: 'Test Patient',
  phone: '98765 43210',
  email: 'Patient@Example.com',
  password: 'correct horse 1',
  preferredLanguage: 'te',
  consentAcknowledged: true,
};

describe('Patient registration and sign-in', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp({ authRateLimitMax: 100 });

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(replSet.getUri('kommineni_auth_test'));
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });

  it('registers a patient, signs them in, and stores only hashes', async () => {
    const agent = request.agent(app);
    const res = await agent.post(`${BASE}/register`).send(patient);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({
      fullName: 'Test Patient',
      phone: '+919876543210',
      email: 'patient@example.com',
      role: 'patient',
    });
    expect(JSON.stringify(res.body)).not.toMatch(/password|scrypt/i);

    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);

    const stored = await User.findOne({ phone: '+919876543210' }).select('+passwordHash').lean<{
      passwordHash: string;
    }>();
    expect(stored?.passwordHash).toMatch(/^scrypt\$/);
    const token = /kh_session=([^;]+)/.exec(cookie)![1];
    expect(await Session.countDocuments({ tokenHash: token })).toBe(0);

    const me = await agent.get(`${BASE}/me`);
    expect(me.body.data.user.fullName).toBe('Test Patient');
    expect(me.headers['cache-control']).toBe('no-store');
  });

  it('rejects duplicate phone and email, including simultaneous requests', async () => {
    const phone = await request(app).post(`${BASE}/register`).send({ ...patient, phone: '+91-9876543210', email: '' });
    expect([phone.status, phone.body.error.code]).toEqual([409, 'PHONE_TAKEN']);
    const email = await request(app).post(`${BASE}/register`).send({ ...patient, phone: '9876500000' });
    expect([email.status, email.body.error.code]).toEqual([409, 'EMAIL_TAKEN']);

    const body = { ...patient, phone: '9876511111', email: '' };
    const race = await Promise.all([1, 2, 3].map(() => request(app).post(`${BASE}/register`).send(body)));
    expect(race.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    // A second account without an email must be allowed.
    const noEmail = await request(app).post(`${BASE}/register`).send({ ...body, phone: '9876522222' });
    expect(noEmail.status).toBe(201);
  });

  it('refuses attempts to self-assign a staff role, and invalid input', async () => {
    const role = await request(app).post(`${BASE}/register`).send({ ...patient, phone: '9876533333', email: '', role: 'super_admin' });
    expect(role.status).toBe(400);
    const bad = await request(app).post(`${BASE}/register`).send({ ...patient, phone: '12345', password: 'short', consentAcknowledged: false });
    expect(bad.status).toBe(400);
    expect(Object.keys(bad.body.error.fields).sort()).toEqual(['consentAcknowledged', 'password', 'phone']);
  });

  it('signs in with phone or email and ends the session on sign-out', async () => {
    const byPhone = await request(app).post(`${BASE}/login`).send({ identifier: '09876543210', password: patient.password });
    expect(byPhone.status).toBe(200);

    const agent = request.agent(app);
    const login = await agent.post(`${BASE}/login`).send({ identifier: 'PATIENT@example.com', password: patient.password });
    expect(login.status).toBe(200);
    const cookie = login.headers['set-cookie'][0].split(';')[0];

    await agent.post(`${BASE}/logout`);
    expect((await agent.get(`${BASE}/me`)).body.data.user).toBeNull();
    // The old token must be dead on the server, not just cleared in the browser.
    const replay = await request(app).get(`${BASE}/me`).set('Cookie', cookie);
    expect(replay.body.data.user).toBeNull();
  });

  it('gives the same answer for a wrong password and an unknown account', async () => {
    const wrong = await request(app).post(`${BASE}/login`).send({ identifier: '9876543210', password: 'wrong-password' });
    const unknown = await request(app).post(`${BASE}/login`).send({ identifier: '9000000000', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    const injection = await request(app).post(`${BASE}/login`).send({ identifier: { $ne: null }, password: { $ne: null } });
    expect(injection.status).toBe(400);
  });

  it('locks out disabled accounts and expired sessions', async () => {
    const agent = request.agent(app);
    await agent.post(`${BASE}/register`).send({ ...patient, phone: '9876544444', email: '' });
    const user = await User.findOne({ phone: '+919876544444' });
    await Session.updateMany({ user: user._id }, { expiresAt: new Date(Date.now() - 1000) });
    expect((await agent.get(`${BASE}/me`)).body.data.user).toBeNull();

    await agent.post(`${BASE}/login`).send({ identifier: '9876544444', password: patient.password });
    await User.updateOne({ _id: user._id }, { status: 'disabled' });
    expect((await agent.get(`${BASE}/me`)).body.data.user).toBeNull();
    const login = await agent.post(`${BASE}/login`).send({ identifier: '9876544444', password: patient.password });
    expect(login.status).toBe(403);
  });

  it('blocks cross-site requests and repeated failed sign-ins', async () => {
    const cross = await request(app).post(`${BASE}/logout`).set('Origin', 'https://evil.example');
    expect(cross.status).toBe(403);

    const limited = createExpressApp({ authRateLimitMax: 2 });
    const attempt = () => request(limited).post(`${BASE}/login`).send({ identifier: '9876543210', password: 'nope' });
    expect([(await attempt()).status, (await attempt()).status, (await attempt()).status]).toEqual([401, 401, 429]);
  });

  it('normalises Indian and international numbers', () => {
    for (const p of ['9876543210', '09876543210', '919876543210', '+91 98765-43210']) {
      expect(normalizePhone(p)).toBe('+919876543210');
    }
    expect(normalizePhone('+1 (415) 555-0100')).toBe('+14155550100');
    for (const p of ['1234567890', '98765', 'abc', '']) expect(normalizePhone(p)).toBeNull();
  });
});
