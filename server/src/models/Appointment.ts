import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { CONSULTATION_TYPES } from './DoctorAvailability.ts';

export const APPOINTMENT_STATUSES = [
  'pending_payment',
  'requested',
  'confirmed',
  'checked_in',
  'in_consultation',
  'completed',
  'no_show',
  'rejected',
  'cancelled',
  'expired',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'not_required',
  'due_at_hospital',
  'pending',
  'paid',
  'refund_due',
  'refunded',
] as const;

const appointmentSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    patient: {
      fullName: { type: String, required: true, trim: true, maxlength: 120 },
      age: { type: Number, required: true, min: 0, max: 120 },
      gender: { type: String, enum: ['male', 'female', 'other'], required: true },
      phone: { type: String, required: true, maxlength: 16 },
      email: { type: String, default: null, maxlength: 160 },
      type: { type: String, enum: ['new', 'existing'], required: true },
    },
    consultationType: { type: String, enum: CONSULTATION_TYPES, required: true },
    reason: { type: String, required: true, trim: true, maxlength: 500 },
    // Hospital-local (IST) calendar date and start time.
    date: { type: String, required: true },
    time: { type: String, required: true },
    slotMinutes: { type: Number, required: true },
    // Queue number for this doctor and day, given at check-in.
    tokenNumber: { type: Number, default: null },
    // Set by the doctor; shown to the patient as the steps of the visit.
    tests: { type: String, enum: ['none', 'ordered', 'done'], default: 'none' },
    followUpDate: { type: String, default: null },
    followUpReminded: { type: Boolean, default: false },
    // Private video room for this visit. Never sent to the desk or shown publicly.
    meetingUrl: { type: String, default: null, maxlength: 500 },
    status: { type: String, enum: APPOINTMENT_STATUSES, required: true },
    statusNote: { type: String, default: '', maxlength: 200 },
    // True while the appointment occupies its slot.
    holdsSlot: { type: Boolean, default: true },
    // An unpaid online booking gives its slot back at this time.
    holdExpiresAt: { type: Date, default: null },
    payment: {
      method: { type: String, enum: ['at_hospital', 'online'], required: true },
      status: { type: String, enum: PAYMENT_STATUSES, required: true },
      // Fee at the time of booking, in paise; null when the hospital has not published one.
      amountPaise: { type: Number, default: null },
      orderId: { type: String },
      paymentId: { type: String },
    },
    consentAcknowledgedAt: { type: Date, required: true },
    history: {
      type: [
        new Schema(
          { status: String, by: { type: String, default: null }, at: { type: Date, default: Date.now }, note: String },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// The database itself guarantees that a slot can never be booked twice.
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { holdsSlot: true } }
);
appointmentSchema.index(
  { 'payment.orderId': 1 },
  { unique: true, partialFilterExpression: { 'payment.orderId': { $type: 'string' } } }
);
appointmentSchema.index({ user: 1, date: -1 });
appointmentSchema.index({ date: 1, time: 1 });
appointmentSchema.index({ status: 1, holdExpiresAt: 1 });
appointmentSchema.index({ followUpDate: 1, followUpReminded: 1 });

export type AppointmentDoc = InferSchemaType<typeof appointmentSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const Appointment =
  mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
