import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const localizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    te: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const feedbackSchema = new Schema(
  {
    patientDisplayName: { type: localizedTextSchema, required: true },
    departmentLabel: { type: localizedTextSchema, required: true },
    quote: { type: localizedTextSchema, required: true },
    // Set when the patient wrote it themselves after a finished visit.
    appointment: { type: Schema.Types.ObjectId, ref: 'Appointment' },
    patientConsentGiven: { type: Boolean, required: true, default: false },
    moderationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    isDemo: { type: Boolean, default: false },
    verifiedBy: { type: String, default: null },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

feedbackSchema.index({ moderationStatus: 1, patientConsentGiven: 1, isDemo: 1, createdAt: -1 });

feedbackSchema.index(
  { appointment: 1 },
  { unique: true, partialFilterExpression: { appointment: { $type: 'objectId' } } }
);

export type FeedbackDoc = InferSchemaType<typeof feedbackSchema>;
export const Feedback =
  mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);
