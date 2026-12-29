import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const nullableLocalizedTextSchema = new Schema(
  {
    en: { type: String, trim: true, default: null },
    te: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const hospitalSettingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'primary' },
    hospitalName: { type: localizedTextSchema, required: true },
    address: { type: nullableLocalizedTextSchema, default: null },
    receptionPhone: { type: String, trim: true, default: null },
    emergencyPhone: { type: String, trim: true, default: null },
    nationalEmergencyNumber: { type: String, required: true, default: '112' },
    email: { type: String, trim: true, default: null },
    opdHours: { type: nullableLocalizedTextSchema, default: null },
    emergencyHours: { type: nullableLocalizedTextSchema, default: null },
    mapEmbedUrl: { type: String, trim: true, default: null },
    mapDirectionsUrl: { type: String, trim: true, default: null },
    aboutOverview: { type: localizedTextSchema, required: true },
    mission: { type: localizedTextSchema, required: true },
    vision: { type: localizedTextSchema, required: true },
    careApproach: { type: localizedTextSchema, required: true },
    // Everything below is optional: the website shows "to be confirmed" until it is filled in.
    infrastructure: { type: nullableLocalizedTextSchema, default: null },
    capabilities: { type: [localizedTextSchema], default: [] },
    admissionInfo: { type: nullableLocalizedTextSchema, default: null },
    dischargeInfo: { type: nullableLocalizedTextSchema, default: null },
    visitingHours: { type: nullableLocalizedTextSchema, default: null },
    insuranceInfo: { type: nullableLocalizedTextSchema, default: null },
    billingInfo: { type: nullableLocalizedTextSchema, default: null },
    patientGuidelines: { type: nullableLocalizedTextSchema, default: null },
    ambulancePhone: { type: String, trim: true, default: null },
    emergencyInstructions: { type: [localizedTextSchema], default: [] },
    insurers: { type: [localizedTextSchema], default: [] },
    whatsappPhone: { type: String, trim: true, default: null },
    virtualTourUrl: { type: String, trim: true, default: null },
    facebookUrl: { type: String, trim: true, default: null },
    instagramUrl: { type: String, trim: true, default: null },
    youtubeUrl: { type: String, trim: true, default: null },
    linkedinUrl: { type: String, trim: true, default: null },
    isDemo: { type: Boolean, default: false },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

export type HospitalSettingsDoc = InferSchemaType<typeof hospitalSettingsSchema>;
export const HospitalSettings =
  mongoose.models.HospitalSettings ||
  mongoose.model('HospitalSettings', hospitalSettingsSchema);
