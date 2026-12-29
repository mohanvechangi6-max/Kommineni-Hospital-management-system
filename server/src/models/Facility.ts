import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { photoField, stockPhotoField } from './photoField.ts';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const facilitySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    category: { type: localizedTextSchema, required: true },
    summary: { type: localizedTextSchema, required: true },
    highlights: { type: [localizedTextSchema], default: [] },
    photo: photoField,
    stockPhoto: stockPhotoField,
    imagePath: { type: String, trim: true, default: null },
    imageIsIllustrative: { type: Boolean, default: true },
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

facilitySchema.index({ status: 1, isDemo: 1, displayOrder: 1 });

export type FacilityDoc = InferSchemaType<typeof facilitySchema>;
export const Facility =
  mongoose.models.Facility || mongoose.model('Facility', facilitySchema);
