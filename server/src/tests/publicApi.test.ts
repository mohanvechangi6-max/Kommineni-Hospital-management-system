import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createExpressApp } from '../app.ts';
import { seedDemoData } from '../scripts/seedDemoData.ts';
import { ContactMessage } from '../models/ContactMessage.ts';
import { Feedback } from '../models/Feedback.ts';
import { Department } from '../models/Department.ts';
import { PERMISSIONS, ROLES, roleHasPermission } from '../config/permissions.ts';

describe('Phase 1 Hospital API & Database Integration Tests', () => {
  let replSet: MongoMemoryReplSet;
  const app = createExpressApp({ contactRateLimitMax: 3 });

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    const uri = replSet.getUri('kommineni_hospital_test');
    await mongoose.connect(uri);
    await seedDemoData({ forceNodeEnv: 'test' });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (replSet) {
      await replSet.stop();
    }
  });

  it('responds healthy on /health and ready on /ready when MongoDB is connected', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.success).toBe(true);
    expect(healthRes.body.data.status).toBe('ok');

    const readyRes = await request(app).get('/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.success).toBe(true);
    expect(readyRes.body.data.database).toBe('connected');
  });

  it('refuses to run demo seed when NODE_ENV=production', async () => {
    await expect(seedDemoData({ forceNodeEnv: 'production' })).rejects.toThrow(
      /production/i
    );
  });

  it('serves aggregated homepage content from MongoDB including 13 unpublished specialty templates', async () => {
    const res = await request(app).get('/api/v1/public/homepage');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['x-request-id']).toBeTruthy();

    const { data } = res.body;
    expect(data.settings.nationalEmergencyNumber).toBe('112');
    expect(data.settings.address).toBeNull();
    expect(data.draftDepartmentTemplatesCount).toBe(13);
    expect(data.departments.length).toBeGreaterThanOrEqual(6);
    expect(data.departments.every((d: { status: string }) => d.status === 'published')).toBe(true);
    expect(data.doctors.length).toBeGreaterThanOrEqual(5);
    expect(data.facilities.length).toBeGreaterThanOrEqual(3);
    expect(data.healthPackages.length).toBeGreaterThanOrEqual(3);
    expect(data.articles.length).toBeGreaterThanOrEqual(3);
    expect(data.testimonials.length).toBeGreaterThanOrEqual(2);
  });

  it('excludes demo records from public endpoints when NODE_ENV=production', async () => {
    const originalEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const [deptRes, docRes, facRes, pkgRes, artRes, testRes] = await Promise.all([
        request(app).get('/api/v1/public/departments'),
        request(app).get('/api/v1/public/doctors'),
        request(app).get('/api/v1/public/facilities'),
        request(app).get('/api/v1/public/packages'),
        request(app).get('/api/v1/public/articles'),
        request(app).get('/api/v1/public/testimonials'),
      ]);

      expect(deptRes.body.data).toEqual([]);
      expect(docRes.body.data).toEqual([]);
      expect(facRes.body.data).toEqual([]);
      expect(pkgRes.body.data).toEqual([]);
      expect(artRes.body.data).toEqual([]);
      expect(testRes.body.data).toEqual([]);
    } finally {
      process.env.NODE_ENV = originalEnv;
    }
  });

  it('never exposes unapproved or unconsented testimonials or draft departments', async () => {
    await Feedback.create({
      patientDisplayName: { en: 'Unconsented Test', te: 'అనుమతి లేదు' },
      departmentLabel: { en: 'Demo Cardiology', te: 'డెమో కార్డియాలజీ' },
      quote: { en: 'Should remain hidden.', te: 'దాచబడాలి.' },
      patientConsentGiven: false,
      moderationStatus: 'approved',
      isDemo: true,
    });

    await Feedback.create({
      patientDisplayName: { en: 'Pending Test', te: 'పెండింగ్' },
      departmentLabel: { en: 'Demo Cardiology', te: 'డెమో కార్డియాలజీ' },
      quote: { en: 'Should remain hidden.', te: 'దాచబడాలి.' },
      patientConsentGiven: true,
      moderationStatus: 'pending',
      isDemo: true,
    });

    const feedbackRes = await request(app).get('/api/v1/public/testimonials');
    expect(feedbackRes.status).toBe(200);
    expect(
      feedbackRes.body.data.every(
        (f: { patientConsentGiven: boolean; moderationStatus: string }) =>
          f.patientConsentGiven === true && f.moderationStatus === 'approved'
      )
    ).toBe(true);

    const draftDept = await Department.findOne({ slug: 'cardiology' }).lean<{ status: string }>();
    expect(draftDept?.status).toBe('draft');

    const deptRes = await request(app).get('/api/v1/public/departments?search=Cardiology');
    expect(
      deptRes.body.data.some((d: { slug: string }) => d.slug === 'cardiology')
    ).toBe(false);
  });

  it('supports pagination, filtering, and enforces max page size <= 50', async () => {
    const filteredDocs = await request(app).get(
      '/api/v1/public/doctors?department=demo-cardiology&page=1&limit=5'
    );
    expect(filteredDocs.status).toBe(200);
    expect(filteredDocs.body.data.length).toBe(1);
    expect(filteredDocs.body.meta.pagination.limit).toBe(5);

    const tooLargeRes = await request(app).get('/api/v1/public/departments?limit=500');
    expect(tooLargeRes.status).toBe(400);
    expect(tooLargeRes.body.success).toBe(false);
    expect(tooLargeRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('serves OpenAPI JSON outside production', async () => {
    const res = await request(app).get('/api/v1/openapi.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.1.0');
    expect(res.body.paths['/contact']).toBeDefined();
  });

  it('validates contact enquiries, blocks mass-assignment, persists to MongoDB, and enforces rate limiting', async () => {
    // Rejects invalid & mass-assignment fields
    const badRes = await request(app)
      .post('/api/v1/contact')
      .send({
        fullName: 'A',
        phone: 'bad',
        subject: 'x',
        message: 'short',
        consentAcknowledged: false,
        status: 'responded',
      });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.error.code).toBe('VALIDATION_ERROR');

    // Valid submissions persist to MongoDB with atomic reference IDs
    const validPayload = {
      fullName: 'Test Visitor One',
      phone: '+91 9876543210',
      email: 'visitor@example.com',
      subject: 'Cardiology enquiry',
      message: 'Please let me know when outpatient consultation hours will be announced.',
      preferredLanguage: 'en',
      consentAcknowledged: true,
    };

    const res1 = await request(app).post('/api/v1/contact').send(validPayload);
    expect(res1.status).toBe(201);
    expect(res1.body.success).toBe(true);
    expect(res1.body.data.referenceId).toMatch(/^INQ-\d{4}-0001$/);
    expect(res1.body.data.notificationStatus).toBe('email_not_configured');

    const stored = await ContactMessage.findOne({
      referenceId: res1.body.data.referenceId,
    }).lean();
    expect(stored).not.toBeNull();

    const res2 = await request(app).post('/api/v1/contact').send(validPayload);
    expect(res2.status).toBe(201);
    expect(res2.body.data.referenceId).toMatch(/^INQ-\d{4}-0002$/);

    // 4th request from same IP exceeds contactRateLimitMax=3 -> 429 RATE_LIMITED
    const res3 = await request(app).post('/api/v1/contact').send(validPayload);
    expect(res3.status).toBe(429);
    expect(res3.body.success).toBe(false);
    expect(res3.body.error.code).toBe('RATE_LIMITED');
  });

  it('enforces baseline clinical privacy boundaries in RBAC permission definitions', () => {
    expect(roleHasPermission(ROLES.DOCTOR, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(true);
    expect(roleHasPermission(ROLES.RECEPTIONIST, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(false);
    expect(roleHasPermission(ROLES.BILLING_STAFF, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(false);
    expect(roleHasPermission(ROLES.PHARMACIST, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(false);
    expect(roleHasPermission(ROLES.SUPER_ADMIN, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(false);
    expect(roleHasPermission(ROLES.HOSPITAL_ADMIN, PERMISSIONS.CLINICAL_NOTES_READ)).toBe(false);
  });
});
