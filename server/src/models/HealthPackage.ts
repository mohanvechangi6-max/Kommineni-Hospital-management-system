import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

export const HEALTH_CONCERNS = ['general', 'heart', 'diabetes', 'women', 'bones', 'kidney', 'liver', 'thyroid', 'cancer'] as const;

const healthPackageSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    audience: { type: localizedTextSchema, required: true },
    summary: { type: localizedTextSchema, required: true },
    pricePaise: { type: Number, min: 0, default: null },
    fastingRequired: { type: Boolean, default: false },
    estimatedDuration: { type: localizedTextSchema, required: true },
    // Chosen by the medical team. A package without them is never suggested by the finder.
    concerns: { type: [String], enum: HEALTH_CONCERNS, default: [] },
    minAge: { type: Number, min: 0, max: 120, default: null },
    maxAge: { type: Number, min: 0, max: 120, default: null },
    includedTests: { type: [localizedTextSchema], default: [] },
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

healthPackageSchema.index({ status: 1, isDemo: 1, displayOrder: 1 });

export type HealthPackageDoc = InferSchemaType<typeof healthPackageSchema>;
export const HealthPackage =
  mongoose.models.HealthPackage ||
  mongoose.model('HealthPackage', healthPackageSchema);
