import mongoose, { Schema, type InferSchemaType } from 'mongoose';

export const CONSULTATION_TYPES = ['in_person', 'phone', 'video'] as const;

const doctorAvailabilitySchema = new Schema(
  {
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true, unique: true },
    // 0 = Sunday ... 6 = Saturday
    days: { type: [Number], default: [] },
    sessions: {
      type: [new Schema({ start: String, end: String }, { _id: false })],
      default: [],
    },
    slotMinutes: { type: Number, min: 5, max: 120, default: 15 },
    leaveDates: { type: [String], default: [] },
    consultationTypes: { type: [String], enum: CONSULTATION_TYPES, default: ['in_person'] },
    // When true, a booking stays "requested" until the hospital desk approves it.
    requiresApproval: { type: Boolean, default: false },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

export type DoctorAvailabilityDoc = InferSchemaType<typeof doctorAvailabilitySchema>;
export const DoctorAvailability =
  mongoose.models.DoctorAvailability ||
  mongoose.model('DoctorAvailability', doctorAvailabilitySchema);
