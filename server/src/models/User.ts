import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { ROLES } from '../config/permissions.ts';

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    // Normalised to E.164 (e.g. +919876543210) before saving.
    phone: { type: String, required: true, unique: true, trim: true, maxlength: 16 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160, default: null },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.PATIENT },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    preferredLanguage: { type: String, enum: ['en', 'te'], default: 'en' },
    consentAcknowledgedAt: { type: Date, required: true },
    // Set while the person has a profile photo; the file itself is in UserPhoto.
    photoVersion: { type: Number, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Email is optional, so uniqueness applies only to accounts that have one.
userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
);

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User = mongoose.models.User || mongoose.model('User', userSchema);
