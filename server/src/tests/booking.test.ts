import crypto from 'crypto';
import http from 'http';
import type { AddressInfo } from 'net';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { io as connect, type Socket } from 'socket.io-client';
import sharp from 'sharp';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { Appointment } from '../models/Appointment.ts';
import { Department } from '../models/Department.ts';
import { Notification } from '../models/Notification.ts';
import { User } from '../models/User.ts';
import { MedicineReminder } from '../models/MedicineReminder.ts';
import { sendDueReminders } from '../services/reminderService.ts';
import { startRealtime } from '../realtime.ts';
import { hospitalNow, slotsForDate } from '../utils/schedule.ts';

const API = '/api/v1';
const l = (en: string) => ({ en, te: '' });
const tomorrow = hospitalNow(1).date;
const later = hospitalNow(3).date;
const PDF = Buffer.from('%PDF-1.4 test report');
const scheduleBody = (extra = {}) => ({
  days: [0, 1, 2, 3, 4, 5, 6],
  sessions: [{ start: '09:00', end: '13:00' }],
  slotMinutes: 15,
  consultationTypes: ['in_person'],
  ...extra,
});
const hmac = (secret: string, payload: string) => crypto.createHmac('sha256', secret).update(payload).digest('hex');

describe('Appointments', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp({ authRateLimitMax: 1000, bookingRateLimitMax: 1000 });
  type Agent = ReturnType<typeof request.agent>;
  let nextPhone = 9100000000;
  let admin: Agent, reception: Agent, doctorLogin: Agent, otherDoctorLogin: Agent, patient: Agent;
  let departmentId: string, doctorId: string, otherDoctorId: string;

  async function signUp(role?: string) {
    const agent = request.agent(app);
    const phone = String(nextPhone++);
    const res = await agent
      .post(`${API}/auth/register`)
      .send({ fullName: `User ${phone}`, phone, password: 'password-1', consentAcknowledged: true });
    if (role) await User.updateOne({ phone: `+91${phone}` }, { role });
    return Object.assign(agent, { userId: res.body.data.user.id as string, phone, cookie: res.headers['set-cookie'][0].split(';')[0] });
  }
  async function addDoctor(name: string) {
    const res = await admin.post(`${API}/admin/doctors`).send({
      name: l(name), department: departmentId, designation: l('Physician'), consultationFeePaise: 50000, status: 'published',
    });
    expect(res.status).toBe(201);
    const id = res.body.data._id as string;
    expect((await reception.put(`${API}/admin/schedules/${id}`).send(scheduleBody())).status).toBe(200);
    return id;
  }
  const booking = (time: string, extra: Record<string, unknown> = {}) => ({
    doctorId, date: tomorrow, time, consultationType: 'in_person', reason: 'Fever for two days',
    patient: { fullName: 'Lakshmi', age: 42, gender: 'female', phone: '9876543210', email: '', type: 'new' },
    paymentMethod: 'at_hospital', consentAcknowledged: true, ...extra,
  });
  const book = (agent: Agent, time: string, extra = {}) => agent.post(`${API}/appointments`).send(booking(time, extra));
  const slot = async (time: string, date = tomorrow, id = doctorId) =>
    (await request(app).get(`${API}/public/doctors/${id}/slots?date=${date}`)).body.data.find((s: any) => s.time === time)
      ?.available;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
    await mongoose.connect(replSet.getUri('kommineni_booking_test'));
    const [a, r, d1, d2, p] = await Promise.all([signUp('super_admin'), signUp('receptionist'), signUp(), signUp(), signUp()]);
    [admin, reception, doctorLogin, otherDoctorLogin, patient] = [a, r, d1, d2, p];
    const dept = await admin.post(`${API}/admin/departments`).send({
      name: l('General Medicine'), shortDescription: l('Short'), overview: l('Long'), status: 'published',
    });
    departmentId = dept.body.data._id;
    doctorId = await addDoctor('Dr One');
    otherDoctorId = await addDoctor('Dr Two');
    expect((await admin.put(`${API}/admin/staff/${d1.userId}`).send({ role: 'doctor', doctorId })).status).toBe(200);
    expect((await admin.put(`${API}/admin/staff/${d2.userId}`).send({ role: 'doctor', doctorId: otherDoctorId })).status).toBe(200);
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await replSet?.stop();
  });
  afterEach(() => vi.restoreAllMocks());

  describe('access control', () => {
    it('keeps patients, doctors and visitors out of admin areas', async () => {
      for (const area of ['appointments', 'schedules', 'staff', 'enquiries', 'settings', 'departments', 'doctors', 'packages', 'facilities', 'gallery', 'articles', 'testimonials', 'events', 'tips', 'requests', 'donors']) {
        expect((await request(app).get(`${API}/admin/${area}`)).status, area).toBe(401);
        expect((await patient.get(`${API}/admin/${area}`)).status, area).toBe(403);
        expect((await doctorLogin.get(`${API}/admin/${area}`)).status, area).toBe(403);
        expect((await admin.get(`${API}/admin/${area}`)).status, area).toBe(200);
      }
      expect((await reception.get(`${API}/admin/staff`)).status).toBe(403);
      expect((await reception.get(`${API}/admin/settings`)).status).toBe(403);
      expect((await patient.get(`${API}/doctor/appointments`)).status).toBe(403);
      expect((await reception.get(`${API}/doctor/appointments`)).status).toBe(403);
    });

    it('stops staff from raising roles above their own', async () => {
      const [manager, someone, boss] = await Promise.all([signUp('hospital_admin'), signUp(), signUp('super_admin')]);
      expect((await manager.put(`${API}/admin/staff/${someone.userId}`).send({ role: 'receptionist' })).status).toBe(200);
      expect((await manager.put(`${API}/admin/staff/${someone.userId}`).send({ role: 'hospital_admin' })).status).toBe(403);
      expect((await manager.put(`${API}/admin/staff/${manager.userId}`).send({ role: 'receptionist' })).status).toBe(403);
      expect((await manager.put(`${API}/admin/staff/${boss.userId}`).send({ role: 'patient' })).status).toBe(403);
      expect((await admin.put(`${API}/admin/staff/${someone.userId}`).send({ role: 'super_admin' })).status).toBe(403);
      expect((await admin.put(`${API}/admin/staff/${someone.userId}`).send({ role: 'doctor', doctorId })).status).toBe(409);
      expect((await admin.get(`${API}/admin/staff/lookup?phone=${someone.phone}`)).body.data.role).toBe('receptionist');
    });

    it('shows an appointment and its report only to the right people', async () => {
      const res = await book(patient, '09:00');
      const id = res.body.data.appointment._id;
      const upload = (agent: Agent, body: Buffer) =>
        agent.post(`${API}/appointments/${id}/report`).set('Content-Type', 'application/pdf').send(body);
      expect((await upload(patient, Buffer.from('<script>alert(1)</script>'))).status).toBe(400);
      expect((await upload(otherDoctorLogin, PDF)).status).toBe(404);
      expect((await upload(patient, PDF)).status).toBe(201);

      const stranger = await signUp();
      const statusFor = async (agent: Agent, path: string) => (await agent.get(`${API}/appointments/${id}/${path}`)).status;
      expect([await statusFor(patient, 'report'), await statusFor(doctorLogin, 'report')]).toEqual([200, 200]);
      expect([await statusFor(reception, 'report'), await statusFor(admin, 'report')]).toEqual([403, 403]);
      expect([await statusFor(stranger, 'report'), await statusFor(otherDoctorLogin, 'report')]).toEqual([404, 404]);
      expect([await statusFor(stranger, 'slip.pdf'), await statusFor(otherDoctorLogin, 'slip.pdf')]).toEqual([404, 404]);

      const file = await doctorLogin.get(`${API}/appointments/${id}/report`);
      expect(file.headers['content-disposition']).toMatch(/^attachment/);
      const mine = (await doctorLogin.get(`${API}/doctor/appointments`)).body.data.items;
      expect(mine.map((a: any) => a._id)).toContain(id);
      expect((await otherDoctorLogin.get(`${API}/doctor/appointments`)).body.data.items).toEqual([]);
      expect((await otherDoctorLogin.patch(`${API}/doctor/appointments/${id}/status`).send({ status: 'in_consultation' })).status).toBe(404);
      expect((await stranger.post(`${API}/appointments/${id}/cancel`)).status).toBe(404);
      expect((await stranger.post(`${API}/appointments/${id}/reschedule`).send({ date: later, time: '09:00' })).status).toBe(404);
    });
  });

  describe('booking', () => {
    it('never lets two patients take the same slot', async () => {
      const others = await Promise.all([signUp(), signUp(), signUp(), signUp()]);
      const results = await Promise.all(others.map((a) => book(a, '09:15')));
      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409]);
      expect(await slot('09:15')).toBe(false);
      expect(await slot('09:30')).toBe(true);
    });

    it('validates every patient detail and refuses client-set prices or statuses', async () => {
      const bad = await book(patient, '09:30', {
        reason: '', patient: { fullName: 'A', age: 200, gender: 'x', phone: '123', email: 'nope', type: 'vip' },
      });
      expect(bad.status).toBe(400);
      expect(Object.keys(bad.body.error.fields).sort()).toEqual([
        'patient.age', 'patient.email', 'patient.fullName', 'patient.gender', 'patient.phone', 'patient.type', 'reason',
      ]);
      expect((await book(patient, '09:30', { amountPaise: 1 })).status).toBe(400);
      expect((await book(patient, '09:30', { status: 'confirmed' })).status).toBe(400);
      expect((await book(patient, '09:30', { consentAcknowledged: false })).status).toBe(400);
      expect((await book(patient, '09:30', { consultationType: 'phone' })).status).toBe(400);
      expect((await request(app).post(`${API}/appointments`).send(booking('09:30'))).status).toBe(401);
    });

    it('checks the doctor schedule on the server', async () => {
      expect((await book(patient, '09:20')).status).toBe(409);
      expect((await book(patient, '20:00')).status).toBe(409);
      expect((await book(patient, '09:30', { date: hospitalNow(-1).date })).status).toBe(409);
      expect((await book(patient, '09:30', { date: hospitalNow(60).date })).status).toBe(409);
      const saved = await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody({ leaveDates: [tomorrow] }));
      expect(saved.body.data.bookingsOutsideHours).toBeGreaterThan(0);
      expect((await book(patient, '09:30')).status).toBe(409);
      const calendar = (await request(app).get(`${API}/public/doctors/${doctorId}/calendar`)).body.data;
      expect(calendar[1]).toEqual({ date: tomorrow, free: 0 });
      expect(calendar[4].free).toBe(16);
      await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody());
      const overlap = scheduleBody({ sessions: [{ start: '09:00', end: '13:00' }, { start: '12:00', end: '14:00' }] });
      expect((await reception.put(`${API}/admin/schedules/${doctorId}`).send(overlap)).status).toBe(400);
    });

    it('still blocks booked time after the slot length changes', async () => {
      const agent = await signUp();
      expect((await book(agent, '10:15', { doctorId: otherDoctorId })).status).toBe(201);
      await reception.put(`${API}/admin/schedules/${otherDoctorId}`).send(scheduleBody({ slotMinutes: 20 }));
      expect(await slot('10:00', tomorrow, otherDoctorId)).toBe(false);
      expect(await slot('10:20', tomorrow, otherDoctorId)).toBe(false);
      expect(await slot('10:40', tomorrow, otherDoctorId)).toBe(true);
      await reception.put(`${API}/admin/schedules/${otherDoctorId}`).send(scheduleBody());
    });

    it('limits upcoming bookings per account', async () => {
      const hoarder = await signUp();
      const statuses: number[] = [];
      for (let day = 10; day <= 15; day++) statuses.push((await book(hoarder, '09:00', { date: hospitalNow(day).date })).status);
      expect(statuses).toEqual([201, 201, 201, 201, 201, 409]);
    });

    it('cancels and reschedules atomically, freeing the old slot', async () => {
      const [a, b] = await Promise.all([signUp(), signUp()]);
      const id = (await book(a, '10:00')).body.data.appointment._id;
      const taken = (await book(b, '10:30')).body.data.appointment._id;
      const move = (agent: Agent, appt: string, time: string) =>
        agent.post(`${API}/appointments/${appt}/reschedule`).send({ date: tomorrow, time });
      expect((await move(a, id, '10:30')).status).toBe(409);
      expect((await move(a, id, '10:07')).status).toBe(409);
      expect((await move(a, id, '10:45')).body.data.time).toBe('10:45');
      expect([await slot('10:00'), await slot('10:45')]).toEqual([true, false]);

      const race = await Promise.all([move(a, id, '11:00'), move(b, taken, '11:00')]);
      expect(race.map((r) => r.status).sort()).toEqual([200, 409]);

      expect((await a.post(`${API}/appointments/${id}/cancel`)).body.data.status).toBe('cancelled');
      expect((await a.post(`${API}/appointments/${id}/cancel`)).status).toBe(409);
      expect((await move(a, id, '11:15')).status).toBe(409);
      expect((await a.get(`${API}/appointments/${id}/slip.pdf`)).status).toBe(409);
    });

    it('produces a PDF slip, including for Telugu names', async () => {
      const agent = await signUp();
      const patientDetails = { ...booking('').patient, fullName: 'లక్ష్మి Devi' };
      const id = (await book(agent, '11:30', { patient: patientDetails })).body.data.appointment._id;
      const res = await agent.get(`${API}/appointments/${id}/slip.pdf`);
      expect(res.headers['content-type']).toBe('application/pdf');
      expect(res.headers['content-disposition']).toMatch(/APT-\d{4}-\d{4}\.pdf/);
      expect(res.body.subarray(0, 5).toString()).toBe('%PDF-');
    });
  });

  describe('hospital workflow', () => {
    it('approves, checks in, consults and completes, with only allowed steps', async () => {
      await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody({ requiresApproval: true }));
      const agent = await signUp();
      const { appointment } = (await book(agent, '12:00')).body.data;
      expect(appointment.status).toBe('requested');
      const rejected = (await book(agent, '12:15')).body.data.appointment._id;
      await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody());

      const desk = (id: string, status: string, note = '') =>
        reception.patch(`${API}/admin/appointments/${id}/status`).send({ status, note });
      const doctor = (id: string, status: string) =>
        doctorLogin.patch(`${API}/doctor/appointments/${id}/status`).send({ status });
      const id = appointment._id;
      expect((await doctor(id, 'in_consultation')).status).toBe(409);
      expect((await desk(id, 'completed')).status).toBe(409);
      expect((await desk(id, 'confirmed')).status).toBe(200);
      expect((await desk(id, 'checked_in')).status).toBe(200);
      expect((await desk(id, 'in_consultation')).status).toBe(409);
      expect((await doctor(id, 'in_consultation')).status).toBe(200);
      expect((await doctor(id, 'completed')).body.data.status).toBe('completed');
      expect((await agent.post(`${API}/appointments/${id}/cancel`)).status).toBe(409);

      expect((await desk(rejected, 'rejected', 'Doctor in surgery')).status).toBe(200);
      const mine = (await agent.get(`${API}/appointments/mine`)).body.data;
      expect(mine.find((a: any) => a._id === rejected)).toMatchObject({ status: 'rejected', statusNote: 'Doctor in surgery' });
      expect(await slot('12:15')).toBe(true);
    });

    it('searches and filters', async () => {
      const agent = await signUp();
      const { appointment } = (await book(agent, '12:30', {
        patient: { ...booking('').patient, fullName: 'Unique Searchname', phone: '9812345678' },
      })).body.data;
      const find = async (qs: string) =>
        (await reception.get(`${API}/admin/appointments?${qs}`)).body.data.items.map((a: any) => a._id);
      for (const qs of ['q=searchname', 'q=98123%2045678', `q=${appointment.referenceId}`, `q=searchname&department=${departmentId}&doctor=${doctorId}&from=${tomorrow}&to=${tomorrow}&status=confirmed`]) {
        expect(await find(qs), qs).toEqual([appointment._id]);
      }
      expect(await find(`q=searchname&doctor=${otherDoctorId}`)).toEqual([]);
      expect(await find('q=searchname&status=cancelled')).toEqual([]);
      expect(await find('q=.*')).toEqual([]);
    });

    it('records counter payments, and refunds only by an administrator', async () => {
      const agent = await signUp();
      const id = (await book(agent, '12:45')).body.data.appointment._id;
      const pay = (who: Agent, status: string) => who.patch(`${API}/admin/appointments/${id}/payment`).send({ status });
      expect((await pay(reception, 'paid')).body.data.payment.status).toBe('paid');
      expect((await pay(reception, 'paid')).status).toBe(409);
      expect((await agent.post(`${API}/appointments/${id}/cancel`)).body.data.payment.status).toBe('refund_due');
      expect((await pay(reception, 'refunded')).status).toBe(403);
      expect((await pay(admin, 'refunded')).body.data.payment.status).toBe('refunded');
    });

    it('notifies the desk and the assigned doctor, not other doctors', async () => {
      const agent = await signUp();
      const { appointment } = (await book(agent, '09:45')).body.data;
      const about = (list: any) => list.body.data.items.filter((n: any) => n.referenceId === appointment.referenceId).length;
      expect(about(await reception.get(`${API}/notifications`))).toBe(1);
      expect(about(await doctorLogin.get(`${API}/notifications`))).toBe(1);
      expect(about(await otherDoctorLogin.get(`${API}/notifications`))).toBe(0);
      expect(about(await agent.get(`${API}/notifications`))).toBe(0);
      await reception.post(`${API}/notifications/read`);
      expect((await reception.get(`${API}/notifications`)).body.data.unread).toBe(0);
      expect((await doctorLogin.get(`${API}/notifications`)).body.data.unread).toBeGreaterThan(0);
      expect(await Notification.countDocuments({ referenceId: appointment.referenceId })).toBeGreaterThanOrEqual(3);
    });
  });

  describe('live OPD queue', () => {
    it('gives tokens at check-in and shows counts without any patient details', async () => {
      const agent = await signUp();
      const today = hospitalNow().date;
      const ids: string[] = [];
      for (const time of ['11:00', '11:15', '11:30']) {
        const id = (await book(agent, time, { doctorId: otherDoctorId, date: later })).body.data.appointment._id;
        await Appointment.updateOne({ _id: id }, { date: today });
        ids.push(id);
      }
      const move = (who: Agent, area: string, id: string, status: string) =>
        who.patch(`${API}/${area}/appointments/${id}/status`).send({ status });
      const tokens = [];
      for (const id of ids) tokens.push((await move(reception, 'admin', id, 'checked_in')).body.data.tokenNumber);
      expect(tokens).toEqual([1, 2, 3]);
      expect((await move(otherDoctorLogin, 'doctor', ids[0], 'in_consultation')).status).toBe(200);

      const res = await request(app).get(`${API}/public/queue`);
      const queue = res.body.data.queues.find((q: any) => q.doctorId === otherDoctorId);
      expect(queue).toMatchObject({ status: 'in_consultation', currentToken: 1, waiting: 2, estimatedWaitMinutes: 45 });
      expect(JSON.stringify(res.body)).not.toMatch(/Lakshmi|9876543210|Fever|APT-|patient/i);

      await move(otherDoctorLogin, 'doctor', ids[0], 'completed');
      const after = (await request(app).get(`${API}/public/queue`)).body.data.queues.find((q: any) => q.doctorId === otherDoctorId);
      expect(after).toMatchObject({ status: 'waiting', currentToken: null, waiting: 2 });
    });
  });

  describe('website content', () => {
    const post = (area: string, body: object) => admin.post(`${API}/admin/${area}`).send(body);
    const homepage = async () => (await request(app).get(`${API}/public/homepage`)).body.data;

    it('publishes a testimonial only with recorded consent', async () => {
      const body = { patientDisplayName: l('A. Kumar'), departmentLabel: l('General Medicine'), quote: l('The staff explained every step.') };
      expect((await post('testimonials', { ...body, status: 'published', patientConsentGiven: false })).status).toBe(400);
      expect((await post('testimonials', { ...body, status: 'draft' })).status).toBe(201);
      expect((await homepage()).testimonials).toEqual([]);
      expect((await post('testimonials', { ...body, status: 'published', patientConsentGiven: true })).status).toBe(201);
      expect((await homepage()).testimonials).toHaveLength(1);
    });

    it('opens published articles only, with the text sent just for the open article', async () => {
      const body = { title: l('Drink water'), category: l('Health tips'), excerpt: l('A short summary'), body: l('Full text'), authorLabel: l('Dr Reviewer'), readingMinutes: 2 };
      const live = await post('articles', { ...body, status: 'published' });
      expect(live.status, JSON.stringify(live.body)).toBe(201);
      const draft = await post('articles', { ...body, title: l('Hidden'), status: 'draft' });
      expect((await homepage()).articles).toHaveLength(1);
      expect((await homepage()).articles[0].body).toBeUndefined();
      expect((await request(app).get(`${API}/public/articles/${live.body.data.slug}`)).body.data.body.en).toBe('Full text');
      expect((await request(app).get(`${API}/public/articles/${draft.body.data.slug}`)).status).toBe(404);
    });

    it('shows gallery items after an administrator uploads a photo', async () => {
      const id = (await post('gallery', { name: l('Reception'), category: 'reception', status: 'published' })).body.data._id;
      expect((await homepage()).gallery).toEqual([]);
      const jpeg = await sharp({ create: { width: 1400, height: 900, channels: 3, background: '#1685D5' } }).jpeg().toBuffer();
      const put = (agent: Agent, body: Buffer) =>
        agent.put(`${API}/admin/gallery/${id}/photo?isHospital=true&altEn=Reception%20desk&permission=true`).set('Content-Type', 'image/jpeg').send(body);
      expect((await put(patient, jpeg)).status).toBe(403);
      expect((await put(admin, Buffer.from('not an image'))).status).toBe(400);
      const saved = await put(admin, jpeg);
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      const [item] = (await homepage()).gallery;
      expect(item.category).toBe('reception');
      expect((await request(app).get(item.photo.src)).headers['content-type']).toMatch(/^image\//);
    });

    it('accepts only Google Maps embeds and keeps settings that were not sent', async () => {
      const base = { address: l(''), opdHours: l(''), receptionPhone: '', emergencyPhone: '', email: '', mapDirectionsUrl: '', aboutOverview: l('About us') };
      const put = (body: object) => admin.put(`${API}/admin/settings`).send({ ...base, ...body });
      expect((await put({ mapEmbedUrl: 'https://evil.example/map' })).status).toBe(400);
      expect((await put({ whatsappPhone: '9876543210' })).status).toBe(200);
      expect((await put({ visitingHours: l('4 pm to 6 pm') })).status).toBe(200);
      expect((await homepage()).settings).toMatchObject({ whatsappPhone: '9876543210', visitingHours: { en: '4 pm to 6 pm' } });
    });
  });

  describe('patient care features', () => {
    const plan = (who: Agent, id: string, body: object) => who.patch(`${API}/doctor/appointments/${id}/plan`).send(body);
    const mineOf = async (who: Agent, id: string) => (await who.get(`${API}/appointments/mine`)).body.data.find((a: any) => a._id === id);

    it('keeps medical documents between the patient and the treating doctor', async () => {
      const agent = await signUp();
      const stranger = await signUp();
      const id = (await book(agent, '09:30', { date: hospitalNow(6).date })).body.data.appointment._id;
      const add = (who: Agent, body = PDF, kind = 'lab_report') =>
        who.post(`${API}/doctor/appointments/${id}/documents?kind=${kind}&title=Blood%20test`).set('Content-Type', 'application/pdf').send(body);
      expect((await add(otherDoctorLogin)).status).toBe(404);
      expect((await add(reception)).status).toBe(403);
      expect((await add(agent)).status).toBe(403);
      expect((await add(doctorLogin, Buffer.from('<html>'))).status).toBe(400);
      expect((await add(doctorLogin)).status).toBe(201);

      const [doc] = (await agent.get(`${API}/me/documents`)).body.data;
      expect(doc).toMatchObject({ kind: 'lab_report', title: 'Blood test' });
      expect(JSON.stringify(doc)).not.toContain('data');
      expect((await stranger.get(`${API}/me/documents`)).body.data).toEqual([]);
      const open = async (who: any) => (await who.get(`${API}/me/documents/${doc._id}`)).status;
      expect([await open(agent), await open(doctorLogin)]).toEqual([200, 200]);
      expect([await open(stranger), await open(admin), await open(reception), await open(otherDoctorLogin)]).toEqual([404, 404, 404, 404]);
      expect((await request(app).get(`${API}/me/documents`)).status).toBe(401);
      expect((await mineOf(agent, id)).tests).toBe('done');
      expect((await agent.get(`${API}/notifications`)).body.data.items[0].type).toBe('document');
      expect((await otherDoctorLogin.delete(`${API}/doctor/documents/${doc._id}`)).status).toBe(404);
      expect((await doctorLogin.delete(`${API}/doctor/documents/${doc._id}`)).status).toBe(200);
      expect(await open(agent)).toBe(404);
    });

    it('shows the video link to the patient but never to the desk', async () => {
      await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody({ consultationTypes: ['in_person', 'video'] }));
      const agent = await signUp();
      const { appointment } = (await book(agent, '09:45', { date: hospitalNow(6).date, consultationType: 'video' })).body.data;
      const id = appointment._id;
      expect((await plan(doctorLogin, id, { meetingUrl: 'http://insecure.example' })).status).toBe(400);
      expect((await plan(otherDoctorLogin, id, { meetingUrl: 'https://meet.example/a' })).status).toBe(404);
      expect((await plan(doctorLogin, id, { meetingUrl: 'https://meet.example/a' })).status).toBe(200);
      expect((await mineOf(agent, id)).meetingUrl).toBe('https://meet.example/a');
      expect(JSON.stringify((await reception.get(`${API}/admin/appointments?q=${appointment.referenceId}`)).body)).not.toContain('meet.example');
      await agent.post(`${API}/appointments/${id}/cancel`);
      expect((await mineOf(agent, id)).meetingUrl).toBeNull();
      await reception.put(`${API}/admin/schedules/${doctorId}`).send(scheduleBody());
    });

    it('sends medicine and follow-up reminders once, on time', async () => {
      const agent = await signUp();
      const today = hospitalNow().date;
      const body = { medicine: 'Vitamin D', note: 'after food', times: ['08:00', '20:00'], startDate: today, endDate: hospitalNow(3).date };
      expect((await agent.post(`${API}/me/reminders`).send({ ...body, endDate: '2020-01-01' })).status).toBe(400);
      expect((await agent.post(`${API}/me/reminders`).send({ ...body, times: ['25:00'] })).status).toBe(400);
      const [reminder] = (await agent.post(`${API}/me/reminders`).send(body)).body.data;
      const day = hospitalNow(1).date;
      const count = async () => (await agent.get(`${API}/notifications`)).body.data.items.filter((n: any) => n.type === 'medicine').length;
      await sendDueReminders({ date: day, time: '07:59' });
      expect(await count()).toBe(0);
      await Promise.all([sendDueReminders({ date: day, time: '08:00' }), sendDueReminders({ date: day, time: '08:01' })]);
      await sendDueReminders({ date: day, time: '08:05' });
      expect(await count()).toBe(1);
      expect((await patient.delete(`${API}/me/reminders/${reminder._id}`)).status).toBe(404);
      expect((await agent.delete(`${API}/me/reminders/${reminder._id}`)).body.data).toEqual([]);
      expect(await MedicineReminder.countDocuments({ _id: reminder._id })).toBe(0);

      const id = (await book(agent, '10:00', { date: hospitalNow(6).date })).body.data.appointment._id;
      expect((await plan(doctorLogin, id, { followUpDate: today })).status).toBe(400);
      expect((await plan(doctorLogin, id, { followUpDate: hospitalNow(8).date })).status).toBe(200);
      await sendDueReminders({ date: hospitalNow(7).date, time: '08:59' });
      const followUps = async () => (await agent.get(`${API}/notifications`)).body.data.items.filter((n: any) => n.type === 'follow_up').length;
      expect(await followUps()).toBe(1);
      await sendDueReminders({ date: hospitalNow(7).date, time: '09:00' });
      await sendDueReminders({ date: hospitalNow(7).date, time: '09:01' });
      expect(await followUps()).toBe(2);
    });

    it('takes requests and donors with consent, and shows donors to the desk only', async () => {
      const agent = await signUp();
      const opinion = { department: departmentId, details: 'I would like another doctor to look at my plan.', consentAcknowledged: true };
      expect((await agent.post(`${API}/me/requests/second-opinion`).send({ ...opinion, consentAcknowledged: false })).status).toBe(400);
      expect((await agent.post(`${API}/me/requests/second-opinion`).send(opinion)).status).toBe(201);
      const blood = { bloodGroup: 'O+', units: 2, neededBy: tomorrow, details: 'For a planned surgery', consentAcknowledged: true };
      expect((await agent.post(`${API}/me/requests/blood`).send({ ...blood, bloodGroup: 'Z' })).status).toBe(400);
      expect((await agent.post(`${API}/me/requests/blood`).send(blood)).status).toBe(201);
      const [latest] = (await reception.get(`${API}/admin/requests`)).body.data;
      expect((await reception.patch(`${API}/admin/requests/${latest._id}`).send({ status: 'closed' })).status).toBe(200);
      expect((await agent.get(`${API}/me/requests`)).body.data.map((r: any) => r.status).sort()).toEqual(['closed', 'received']);
      expect((await patient.get(`${API}/me/requests`)).body.data).toEqual([]);

      expect((await agent.put(`${API}/me/donor`).send({ bloodGroup: 'B+', area: 'Guntur', lastDonationDate: '', consentAcknowledged: true })).status).toBe(200);
      expect((await reception.get(`${API}/admin/donors`)).body.data[0]).toMatchObject({ bloodGroup: 'B+', user: { phone: `+91${agent.phone}` } });
      expect((await patient.get(`${API}/admin/donors`)).status).toBe(403);
      await agent.delete(`${API}/me/donor`);
      expect((await reception.get(`${API}/admin/donors`)).body.data).toEqual([]);
    });

    it('accepts feedback only after a finished visit and publishes it only after approval', async () => {
      const agent = await signUp();
      const id = (await book(agent, '10:15', { date: hospitalNow(6).date })).body.data.appointment._id;
      const send = (who: Agent) => who.post(`${API}/me/appointments/${id}/feedback`).send({ displayName: 'Ravi', quote: 'Clear advice from the doctor.', consentAcknowledged: true });
      expect((await send(agent)).status).toBe(404);
      await Appointment.updateOne({ _id: id }, { status: 'completed' });
      expect((await send(patient)).status).toBe(404);
      expect((await send(agent)).status).toBe(201);
      expect((await send(agent)).status).toBe(409);
      expect((await mineOf(agent, id)).hasFeedback).toBe(true);
      expect(JSON.stringify((await request(app).get(`${API}/public/homepage`)).body.data.testimonials)).not.toContain('Clear advice');
    });

    it('lists upcoming events and one tip, and hides past events', async () => {
      const event = (name: string, date: string) => ({ name: l(name), type: 'camp', date, timing: l('9 am'), location: l('Hospital'), summary: l('Check-up'), isFree: true, status: 'published' });
      expect((await admin.post(`${API}/admin/events`).send(event('Past camp', '2020-01-01'))).status).toBe(201);
      expect((await admin.post(`${API}/admin/events`).send(event('Heart camp', tomorrow))).status).toBe(201);
      expect((await admin.post(`${API}/admin/tips`).send({ title: l('Walk daily'), body: l('Thirty minutes helps.'), reviewedBy: l('Dr A'), status: 'published' })).status).toBe(201);
      const home = (await request(app).get(`${API}/public/homepage`)).body.data;
      expect(home.events.map((e: any) => e.name.en)).toEqual(['Heart camp']);
      expect(home.tip.title.en).toBe('Walk daily');
    });
  });

  describe('online payment', () => {
    let orders = 0;
    /** Stands in for Razorpay's servers; signatures are still checked by the real code. */
    function mockGateway(payment: Record<string, unknown> = {}) {
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
        const path = String(url).replace('https://api.razorpay.com/v1', '');
        if (path === '/orders') {
          expect(JSON.parse(String(init?.body)).amount).toBe(50000);
          return Response.json({ id: `order_test${++orders}` });
        }
        return Response.json({ id: 'pay_test1', order_id: `order_test${orders}`, amount: 50000, currency: 'INR', status: 'captured', ...payment });
      });
    }
    const proof = (orderId: string, paymentId = 'pay_test1') => ({
      razorpay_order_id: orderId, razorpay_payment_id: paymentId,
      razorpay_signature: hmac('vitest-key-secret', `${orderId}|${paymentId}`),
    });
    async function start(time: string) {
      const agent = await signUp();
      const { appointment, checkout } = (await book(agent, time, { date: later, paymentMethod: 'online' })).body.data;
      expect(appointment).toMatchObject({ status: 'pending_payment', payment: { status: 'pending', amountPaise: 50000 } });
      const verify = (body: object) => agent.post(`${API}/appointments/${appointment._id}/verify-payment`).send(body);
      return { agent, id: appointment._id as string, orderId: checkout.orderId as string, verify };
    }

    it('confirms only after a genuine, captured payment of the right amount', async () => {
      mockGateway({ amount: 100 });
      const { agent, id, orderId, verify } = await start('09:00');
      expect((await agent.get(`${API}/appointments/${id}/slip.pdf`)).status).toBe(409);
      expect((await verify({ ...proof(orderId), razorpay_signature: 'a'.repeat(64) })).status).toBe(400);
      expect((await verify(proof('order_other'))).status).toBe(400);
      expect((await verify(proof(orderId))).status).toBe(409);
      vi.restoreAllMocks();
      mockGateway({ status: 'failed' });
      expect((await verify(proof(orderId))).status).toBe(409);
      expect((await Appointment.findById(id)).status).toBe('pending_payment');
      vi.restoreAllMocks();
      mockGateway();
      expect((await verify(proof(orderId))).body.data).toMatchObject({ status: 'confirmed', payment: { status: 'paid' } });
      expect((await verify(proof(orderId))).status).toBe(200);
    });

    it('frees unpaid slots, and marks late payments for refund when the slot is gone', async () => {
      mockGateway();
      const first = await start('09:15');
      expect(await slot('09:15', later)).toBe(false);
      await Appointment.updateOne({ _id: first.id }, { holdExpiresAt: new Date(Date.now() - 1000) });
      expect(await slot('09:15', later)).toBe(true);
      expect((await first.agent.get(`${API}/appointments/${first.id}/checkout`)).status).toBe(409);
      expect((await book(await signUp(), '09:15', { date: later })).status).toBe(201);
      expect((await first.verify(proof(first.orderId))).body.data).toMatchObject({ status: 'expired', payment: { status: 'refund_due' } });
    });

    it('accepts only correctly signed webhooks', async () => {
      mockGateway();
      const { id, orderId } = await start('09:30');
      const send = (body: string, signature: string) =>
        request(app).post(`${API}/webhooks/razorpay`).set('Content-Type', 'application/json').set('x-razorpay-signature', signature).send(body);
      const event = (amount: number) =>
        JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_hook1', order_id: orderId, amount, currency: 'INR' } } } });
      expect((await send(event(50000), 'b'.repeat(64))).status).toBe(400);
      expect((await send(event(1), hmac('vitest-webhook-secret', event(1)))).status).toBe(200);
      expect((await Appointment.findById(id)).status).toBe('pending_payment');
      expect((await send(event(50000), hmac('vitest-webhook-secret', event(50000)))).status).toBe(200);
      expect((await Appointment.findById(id)).payment.status).toBe('paid');
    });

    it('releases the slot when the payment service is down', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
      const res = await book(await signUp(), '09:45', { date: later, paymentMethod: 'online' });
      expect([res.status, res.body.error.code]).toEqual([502, 'PAYMENT_GATEWAY_ERROR']);
      expect(await slot('09:45', later)).toBe(true);
    });
  });

  it('sends realtime updates without patient details, only to the right people', async () => {
    const server = http.createServer(app);
    const io = startRealtime(server);
    await new Promise<void>((r) => server.listen(0, r));
    const url = `http://localhost:${(server.address() as AddressInfo).port}`;
    const open = async (agent?: any, origin?: string) => {
      const extraHeaders: Record<string, string> = {};
      if (agent) extraHeaders.Cookie = agent.cookie;
      if (origin) extraHeaders.Origin = origin;
      const socket = connect(url, { transports: ['websocket'], extraHeaders, reconnection: false, forceNew: true });
      const events: unknown[][] = [];
      socket.onAny((...args) => events.push(args));
      const ok = await new Promise<boolean>((r) => {
        socket.on('connect', () => r(true));
        socket.on('connect_error', () => r(false));
      });
      return { socket: socket as Socket, events, ok };
    };
    try {
      expect((await open(patient, 'https://evil.example')).ok).toBe(false);
      const [desk, doctor, other, visitor] = await Promise.all([open(reception), open(doctorLogin), open(otherDoctorLogin), open()]);
      visitor.socket.emit('slots:watch', doctorId);
      await new Promise((r) => setTimeout(r, 100));
      expect((await book(await signUp(), '10:00', { date: later })).status).toBe(201);
      await vi.waitFor(() => expect(visitor.events.length).toBeGreaterThan(0));
      const names = (c: { events: unknown[][] }) => c.events.map((e) => e[0]).sort();
      expect(names(desk)).toEqual(['appointment:changed', 'notification']);
      expect(names(doctor)).toEqual(['appointment:changed', 'notification']);
      expect(names(other)).toEqual([]);
      expect(names(visitor)).toEqual(['slots:changed']);
      expect(JSON.stringify([desk.events, doctor.events, visitor.events])).not.toMatch(/Lakshmi|9876543210|Fever/);
      [desk, doctor, other, visitor].forEach((c) => c.socket.disconnect());
    } finally {
      await io.close();
    }
  });

  it('publishes admin content without internal ids, and protects demo records and links', async () => {
    const { doctors, settings } = (await request(app).get(`${API}/public/homepage`)).body.data;
    const doctor = doctors.find((d: any) => d._id === doctorId);
    expect(doctor).toMatchObject({ name: { en: 'Dr One', te: 'Dr One' }, booking: { requiresApproval: false } });
    expect(doctor.consultationSchedule.en).toBe('Every day · 09:00–13:00');
    expect([doctor.user, doctor.verifiedBy, settings.updatedBy]).toEqual([undefined, undefined, undefined]);
    expect(settings.servicesStatus.onlineBookingOpen).toBe(true);

    const hospital = { address: l('Main Road'), opdHours: l(''), receptionPhone: '08647 123456', emergencyPhone: '', email: '', mapDirectionsUrl: '', aboutOverview: l('About') };
    expect((await admin.put(`${API}/admin/settings`).send(hospital)).status).toBe(200);
    expect((await admin.put(`${API}/admin/settings`).send({ ...hospital, mapDirectionsUrl: 'javascript:alert(1)' })).status).toBe(400);
    const text = { en: 'x', te: 'x' };
    const demo = await Department.create({ slug: 'demo-x', code: 'X', name: text, shortDescription: text, overview: text, isDemo: true });
    expect((await admin.put(`${API}/admin/departments/${demo._id}`).send({ name: l('y'), shortDescription: l('y'), overview: l('y') })).status).toBe(404);
  });

  it('offers no slots on closed days', () => {
    const day = new Date(`${tomorrow}T00:00:00Z`).getUTCDay();
    expect(slotsForDate(scheduleBody({ days: [day] }), tomorrow)).toHaveLength(16);
    expect(slotsForDate(scheduleBody({ days: [(day + 1) % 7] }), tomorrow)).toEqual([]);
  });
});
