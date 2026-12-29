import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

export const DEPARTMENT_CATEGORIES = ['medical', 'surgical', 'women_children', 'critical', 'diagnostics'] as const;
export type DepartmentCategory = (typeof DEPARTMENT_CATEGORIES)[number];

const departmentSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    code: { type: String, required: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    shortDescription: { type: localizedTextSchema, required: true },
    overview: { type: localizedTextSchema, required: true },
    category: { type: String, enum: DEPARTMENT_CATEGORIES, default: 'medical' },
    clinicalFocus: { type: [localizedTextSchema], default: [] },
    // Licensed photograph supplied with the website. Never a picture of this hospital.
    stockPhoto: {
      type: new Schema(
        {
          src: String,
          srcSmall: String,
          alt: localizedTextSchema,
          credit: String,
          license: String,
          licenseUrl: String,
          sourceUrl: String,
        },
        { _id: false }
      ),
      default: undefined,
    },
    // Uploaded by an administrator; the file itself is in DepartmentPhoto.
    photo: {
      type: new Schema(
        { version: Number, alt: localizedTextSchema, isHospital: Boolean, credit: String },
        { _id: false }
      ),
      default: undefined,
    },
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

departmentSchema.index({ status: 1, isDemo: 1, displayOrder: 1 });

export type DepartmentDoc = InferSchemaType<typeof departmentSchema>;
export const Department =
  mongoose.models.Department || mongoose.model('Department', departmentSchema);
