import mongoose, { Schema } from 'mongoose';
import { photoField } from './photoField.ts';

export const GALLERY_CATEGORIES = ['building', 'reception', 'waiting', 'consultation', 'rooms', 'diagnostics', 'equipment', 'infrastructure'] as const;

const localizedTextSchema = new Schema(
  { en: { type: String, required: true, trim: true }, te: { type: String, required: true, trim: true } },
  { _id: false }
);

/** One picture in the hospital gallery. It appears on the website only once a photo is uploaded. */
const galleryItemSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: localizedTextSchema, required: true },
    category: { type: String, enum: GALLERY_CATEGORIES, default: 'building' },
    photo: photoField,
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
galleryItemSchema.index({ status: 1, isDemo: 1, displayOrder: 1 });

export const GalleryItem = mongoose.models.GalleryItem || mongoose.model('GalleryItem', galleryItemSchema);
