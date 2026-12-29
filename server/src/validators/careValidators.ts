import { z } from 'zod';
import { DOCUMENT_KINDS } from '../models/PatientDocument.ts';
import { BLOOD_GROUPS, REQUEST_STATUSES } from '../models/ServiceRequest.ts';
import { objectId } from './appointmentValidators.ts';

const isRealDate = (v: string) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date.').refine(isRealDate, 'Please choose a real date.');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Please choose a time.');
const optionalDate = z.union([z.literal(''), date, z.null()]).transform((v) => v || null);

export const documentQuerySchema = z
  .object({ kind: z.enum(DOCUMENT_KINDS), title: z.string().trim().min(2, 'Please name the document.').max(120) })
  .strict();

export const carePlanSchema = z
  .object({
    tests: z.enum(['none', 'ordered', 'done']).optional(),
    followUpDate: optionalDate.optional(),
    meetingUrl: z
      .union([z.literal(''), z.string().trim().max(500).url().startsWith('https://', 'The link must start with https://')])
      .transform((v) => v || null)
      .optional(),
  })
  .strict();

export const reminderSchema = z
  .object({
    medicine: z.string().trim().min(2, 'Please write the medicine name.').max(120),
    note: z.string().trim().max(200).default(''),
    times: z.array(time).min(1, 'Choose at least one time.').max(6).transform((v) => [...new Set(v)].sort()),
    startDate: date,
    endDate: date,
  })
  .strict()
  .refine((v) => v.endDate >= v.startDate, { path: ['endDate'], message: 'The end date must be after the start date.' });

const consent = z.literal(true, { error: 'Please tick the box to continue.' });

export const secondOpinionSchema = z
  .object({ department: objectId, details: z.string().trim().min(10, 'Please write a little more.').max(1500), consentAcknowledged: consent })
  .strict();

export const bloodRequestSchema = z
  .object({
    bloodGroup: z.enum(BLOOD_GROUPS, { error: 'Please choose a blood group.' }),
    units: z.number().int().min(1).max(20),
    neededBy: date,
    details: z.string().trim().min(5, 'Please write the hospital and patient details.').max(1500),
    consentAcknowledged: consent,
  })
  .strict();

export const donorSchema = z
  .object({
    bloodGroup: z.enum(BLOOD_GROUPS, { error: 'Please choose a blood group.' }),
    area: z.string().trim().min(2, 'Please write your area or town.').max(120),
    lastDonationDate: optionalDate,
    consentAcknowledged: consent,
  })
  .strict();

export const feedbackSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Please write the name to show.').max(80),
    quote: z.string().trim().min(10, 'Please write a little more.').max(1500),
    consentAcknowledged: consent,
  })
  .strict();

export const requestStatusSchema = z.object({ status: z.enum(REQUEST_STATUSES) }).strict();
