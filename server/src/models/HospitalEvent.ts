import mongoose, { Schema } from 'mongoose';

export const EVENT_TYPES = ['camp', 'awareness', 'vaccination'] as const;
const localizedTextSchema = new Schema(
  { en: { type: String, required: true, trim: true }, te: { type: String, required: true, trim: true } },
  { _id: false }
);
const shared = {
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  displayOrder: { type: Number, default: 100 },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  isDemo: { type: Boolean, default: false },
  verifiedBy: { type: String, default: null },
  verifiedAt: { type: Date, default: null },
  createdBy: { type: String, default: null },
  updatedBy: { type: String, default: null },
} as const;

/** Health camp, awareness programme or vaccination drive. Past ones leave the website by themselves. */
const eventSchema = new Schema(
  {
    ...shared,
    name: { type: localizedTextSchema, required: true },
    type: { type: String, enum: EVENT_TYPES, default: 'camp' },
    date: { type: String, required: true },
    timing: { type: localizedTextSchema, required: true },
    location: { type: localizedTextSchema, required: true },
    summary: { type: localizedTextSchema, required: true },
    isFree: { type: Boolean, default: false },
  },
  { timestamps: true }
);
eventSchema.index({ status: 1, date: 1 });
export const HospitalEvent = mongoose.models.HospitalEvent || mongoose.model('HospitalEvent', eventSchema);

/** Short doctor-reviewed tip; the website shows a different one each day. */
const tipSchema = new Schema(
  {
    ...shared,
    title: { type: localizedTextSchema, required: true },
    body: { type: localizedTextSchema, required: true },
    reviewedBy: { type: localizedTextSchema, required: true },
  },
  { timestamps: true }
);
export const HealthTip = mongoose.models.HealthTip || mongoose.model('HealthTip', tipSchema);
