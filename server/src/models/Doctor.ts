import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { photoField } from './photoField.ts';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const doctorSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true },
    designation: { type: localizedTextSchema, required: true },
    qualifications: { type: [String], default: [] },
    languagesSpoken: { type: [String], default: [] },
    // The login that may see this doctor's appointments.
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    consultationSchedule: { type: localizedTextSchema, required: true },
    bio: { type: localizedTextSchema, required: true },
    // Years of practice as confirmed by the doctor; hidden when not given.
    experienceYears: { type: Number, min: 0, max: 80, default: null },
    photo: photoField,
    consultationFeePaise: { type: Number, min: 0, default: null },
    displayOrder: { type: Number, default: 100 },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    isDemo: { type: Boolean, default: false },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    createdBy: { type: String, default: null },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

doctorSchema.index({ status: 1, isDemo: 1, displayOrder: 1 });
doctorSchema.index({ department: 1, status: 1 });
doctorSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } }
);

export type DoctorDoc = InferSchemaType<typeof doctorSchema>;
export const Doctor = mongoose.models.Doctor || mongoose.model('Doctor', doctorSchema);
