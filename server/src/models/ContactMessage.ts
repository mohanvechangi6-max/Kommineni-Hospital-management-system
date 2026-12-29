import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const contactMessageSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, maxlength: 24 },
    email: { type: String, trim: true, lowercase: true, maxlength: 160, default: null },
    subject: { type: String, required: true, trim: true, maxlength: 150 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    preferredLanguage: { type: String, enum: ['en', 'te'], default: 'en' },
    consentAcknowledged: { type: Boolean, required: true },
    status: {
      type: String,
      enum: ['received', 'in_review', 'responded'],
      default: 'received',
    },
    notificationStatus: {
      type: String,
      enum: ['sent', 'email_not_configured', 'failed'],
      default: 'email_not_configured',
    },
    requestId: { type: String, default: null },
    submittedIpHash: { type: String, default: null },
  },
  { timestamps: true }
);

contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ status: 1, createdAt: -1 });

export type ContactMessageDoc = InferSchemaType<typeof contactMessageSchema>;
export const ContactMessage =
  mongoose.models.ContactMessage ||
  mongoose.model('ContactMessage', contactMessageSchema);
