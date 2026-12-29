import { z } from 'zod';
import { APPOINTMENT_STATUSES } from '../models/Appointment.ts';
import { CONSULTATION_TYPES } from '../models/DoctorAvailability.ts';
import { registerSchema } from './authValidators.ts';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id.');
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.')
  .refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), 'Use a valid date.');
export const clockTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use a valid time.');

export const slotsQuerySchema = z.object({ date: isoDate }).strict();

export const bookingSchema = z
  .object({
    doctorId: objectId,
    date: isoDate,
    time: clockTime,
    consultationType: z.enum(CONSULTATION_TYPES),
    reason: z.string().trim().min(3, 'Please enter the reason for your visit.').max(500),
    patient: z
      .object({
        fullName: registerSchema.shape.fullName,
        age: z.number().int().min(0, 'Please enter a valid age.').max(120, 'Please enter a valid age.'),
        gender: z.enum(['male', 'female', 'other']),
        phone: registerSchema.shape.phone,
        email: registerSchema.shape.email,
        type: z.enum(['new', 'existing']),
      })
      .strict(),
    paymentMethod: z.enum(['at_hospital', 'online']),
    consentAcknowledged: z.literal(true),
  })
  .strict();
export type BookingInput = z.infer<typeof bookingSchema>;

export const rescheduleSchema = z.object({ date: isoDate, time: clockTime }).strict();

export const paymentVerifySchema = z
  .object({
    razorpay_order_id: z.string().min(5).max(64),
    razorpay_payment_id: z.string().regex(/^pay_\w{5,60}$/),
    razorpay_signature: z.string().length(64),
  })
  .strict();

export const appointmentFilterSchema = z
  .object({
    q: z.string().trim().max(80).optional(),
    doctor: objectId.optional(),
    department: objectId.optional(),
    from: isoDate.optional(),
    to: isoDate.optional(),
    status: z.enum(APPOINTMENT_STATUSES).optional(),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
  })
  .strict();
export type AppointmentFilter = z.infer<typeof appointmentFilterSchema>;

export const statusChangeSchema = z
  .object({ status: z.enum(APPOINTMENT_STATUSES), note: z.string().trim().max(200).default('') })
  .strict();
export const paymentUpdateSchema = z.object({ status: z.enum(['paid', 'refunded']) }).strict();

export const scheduleSchema = z
  .object({
    days: z.array(z.number().int().min(0).max(6)).max(7).transform((d) => [...new Set(d)]),
    sessions: z
      .array(
        z
          .object({ start: clockTime, end: clockTime })
          .strict()
          .refine((s) => s.end > s.start, 'End time must be after start time.')
      )
      .max(3)
      .refine((list) => {
        const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start));
        return sorted.every((s, i) => i === 0 || s.start >= sorted[i - 1].end);
      }, 'Sessions must not overlap.'),
    slotMinutes: z.number().int().min(5).max(120),
    leaveDates: z.array(isoDate).max(200).default([]),
    consultationTypes: z.array(z.enum(CONSULTATION_TYPES)).min(1, 'Choose at least one consultation type.'),
    requiresApproval: z.boolean().default(false),
  })
  .strict();
export type ScheduleInput = z.infer<typeof scheduleSchema>;
