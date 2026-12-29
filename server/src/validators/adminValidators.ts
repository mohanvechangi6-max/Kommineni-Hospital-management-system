import { z } from 'zod';
import { DEPARTMENT_CATEGORIES } from '../models/Department.ts';
import { HEALTH_CONCERNS } from '../models/HealthPackage.ts';
import { EVENT_TYPES } from '../models/HospitalEvent.ts';
import { GALLERY_CATEGORIES } from '../models/GalleryItem.ts';
import { ROLES } from '../config/permissions.ts';
import { objectId } from './appointmentValidators.ts';

/** The website is in English. `te` is kept in stored records and falls back to the English text. */
const localized = (max: number) =>
  z
    .object({
      en: z.string().trim().min(1, 'This field is required.').max(max),
      te: z.string().trim().max(max).default(''),
    })
    .strict()
    .transform((v) => ({ en: v.en, te: v.te || v.en }));

const optionalLocalized = (max: number) =>
  z
    .object({ en: z.string().trim().max(max).default(''), te: z.string().trim().max(max).default('') })
    .strict()
    .transform((v) => (v.en || v.te ? { en: v.en || v.te, te: v.te || v.en } : null));

const common = {
  displayOrder: z.number().int().min(0).max(9999).default(100),
  status: z.enum(['draft', 'published']).default('draft'),
};
const words = z.array(z.string().trim().min(1).max(80)).max(20).default([]);
const age = z.number().int().min(0).max(120).nullable().default(null);
const link = z
  .union([z.literal(''), z.string().trim().max(1000).url().startsWith('https://', 'The link must start with https://')])
  .transform((v) => v || null);
const paise = z.number().int().min(0).max(1_000_000_000).nullable().default(null);

export const contentSchemas = {
  departments: z
    .object({
      ...common,
      name: localized(120),
      shortDescription: localized(400),
      overview: localized(3000),
      category: z.enum(DEPARTMENT_CATEGORIES).default('medical'),
      clinicalFocus: z.array(localized(200)).max(30).default([]),
    })
    .strict(),
  doctors: z
    .object({
      ...common,
      name: localized(120),
      department: objectId,
      designation: localized(160),
      qualifications: words,
      languagesSpoken: words,
      consultationFeePaise: paise,
      experienceYears: z.number().int().min(0).max(80).nullable().default(null),
      bio: optionalLocalized(3000).default(null),
    })
    .strict(),
  packages: z
    .object({
      ...common,
      name: localized(120),
      audience: localized(200),
      summary: localized(600),
      estimatedDuration: localized(80),
      pricePaise: paise,
      fastingRequired: z.boolean().default(false),
      includedTests: z.array(localized(160)).max(80).default([]),
      concerns: z.array(z.enum(HEALTH_CONCERNS)).default([]),
      minAge: age,
      maxAge: age,
    })
    .strict()
    .refine((v) => v.minAge === null || v.maxAge === null || v.maxAge >= v.minAge, {
      path: ['maxAge'],
      message: 'The oldest age must not be below the youngest.',
    }),
  facilities: z
    .object({
      ...common,
      name: localized(120),
      category: localized(120),
      summary: localized(800),
      highlights: z.array(localized(200)).max(20).default([]),
    })
    .strict(),
  gallery: z.object({ ...common, name: localized(160), category: z.enum(GALLERY_CATEGORIES).default('building') }).strict(),
  articles: z
    .object({
      ...common,
      title: localized(200),
      category: localized(120),
      excerpt: localized(600),
      body: localized(20_000),
      authorLabel: localized(160),
      videoUrl: link.nullable().default(null),
      readingMinutes: z.number().int().min(1).max(60).default(3),
    })
    .strict(),
  events: z
    .object({
      ...common,
      name: localized(160),
      type: z.enum(EVENT_TYPES).default('camp'),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date.'),
      timing: localized(80),
      location: localized(300),
      summary: localized(1000),
      isFree: z.boolean().default(false),
    })
    .strict(),
  tips: z.object({ ...common, title: localized(120), body: localized(500), reviewedBy: localized(160) }).strict(),
  testimonials: z
    .object({
      status: common.status,
      patientDisplayName: localized(80),
      departmentLabel: localized(120),
      quote: localized(1500),
      patientConsentGiven: z.boolean().default(false),
    })
    .strict()
    .refine((v) => v.status === 'draft' || v.patientConsentGiven, {
      path: ['patientConsentGiven'],
      message: 'The patient must agree in writing before this can be shown.',
    }),
};
export type ContentKind = keyof typeof contentSchemas;

const phone = z
  .union([z.literal(''), z.string().trim().regex(/^\+?[0-9\s()-]{3,20}$/, 'Please enter a valid phone number.')])
  .transform((v) => v || null);

export const settingsSchema = z
  .object({
    address: optionalLocalized(400),
    opdHours: optionalLocalized(200),
    receptionPhone: phone,
    emergencyPhone: phone,
    email: z.union([z.literal(''), z.string().trim().email('Please enter a valid email address.')]).transform((v) => v || null),
    mapDirectionsUrl: z
      .union([z.literal(''), z.string().trim().url().startsWith('https://', 'The link must start with https://')])
      .transform((v) => v || null),
    aboutOverview: localized(2000),
    mission: localized(1000).optional(),
    vision: localized(1000).optional(),
    careApproach: localized(1000).optional(),
    infrastructure: optionalLocalized(2000).optional(),
    capabilities: z.array(localized(200)).max(20).optional(),
    admissionInfo: optionalLocalized(3000).optional(),
    dischargeInfo: optionalLocalized(3000).optional(),
    visitingHours: optionalLocalized(1000).optional(),
    insuranceInfo: optionalLocalized(3000).optional(),
    billingInfo: optionalLocalized(3000).optional(),
    patientGuidelines: optionalLocalized(3000).optional(),
    ambulancePhone: phone.optional(),
    emergencyInstructions: z.array(localized(300)).max(12).optional(),
    insurers: z.array(localized(120)).max(100).optional(),
    whatsappPhone: phone.optional(),
    // Shown inside a frame on the website, so only Google's own map address is accepted.
    mapEmbedUrl: z
      .union([z.literal(''), z.string().trim().max(2000).url().startsWith('https://www.google.com/maps/embed', 'Use the link from Google Maps > Share > Embed a map.')])
      .transform((v) => v || null)
      .optional(),
    virtualTourUrl: link.optional(),
    facebookUrl: link.optional(),
    instagramUrl: link.optional(),
    youtubeUrl: link.optional(),
    linkedinUrl: link.optional(),
  })
  .strict();

export const departmentStatusSchema = z.object({ status: z.enum(['draft', 'published']) }).strict();

/** Sent in the query string, because the request body is the photo itself. */
export const photoDetailsSchema = z
  .object({
    altEn: z.string().trim().min(5, 'Please describe the photo.').max(200),
    altTe: z.string().trim().max(200).default(''),
    isHospital: z.enum(['true', 'false']),
    credit: z.string().trim().max(160).default(''),
    permission: z.literal('true', { error: 'Please confirm that the hospital may use this photo.' }),
  })
  .strict()
  .transform((v) => ({
    alt: { en: v.altEn, te: v.altTe || v.altEn },
    isHospital: v.isHospital === 'true',
    credit: v.credit,
  }));
export type PhotoDetails = z.infer<typeof photoDetailsSchema>;

export const enquiryStatusSchema = z
  .object({ status: z.enum(['received', 'in_review', 'responded']) })
  .strict();

export const staffRoleSchema = z
  .object({ role: z.enum(Object.values(ROLES) as [string, ...string[]]), doctorId: objectId.optional() })
  .strict();
