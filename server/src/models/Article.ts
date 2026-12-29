import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { photoField } from './photoField.ts';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const articleSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: localizedTextSchema, required: true },
    excerpt: { type: localizedTextSchema, required: true },
    category: { type: localizedTextSchema, required: true },
    authorLabel: { type: localizedTextSchema, required: true },
    // Full text; paragraphs are separated by blank lines.
    body: { type: localizedTextSchema, default: null },
    videoUrl: { type: String, trim: true, default: null },
    photo: photoField,
    readingMinutes: { type: Number, min: 1, max: 60, default: 3 },
    displayOrder: { type: Number, default: 100 },
    publishedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    isDemo: { type: Boolean, default: false },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
    createdBy: { type: String, default: null },
    updatedBy: { type: String, default: null },
  },
  { timestamps: true }
);

articleSchema.index({ status: 1, isDemo: 1, publishedAt: -1 });

export type ArticleDoc = InferSchemaType<typeof articleSchema>;
export const Article =
  mongoose.models.Article || mongoose.model('Article', articleSchema);
