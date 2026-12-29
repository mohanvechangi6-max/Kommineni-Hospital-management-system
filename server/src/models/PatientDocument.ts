import mongoose, { Schema } from 'mongoose';

export const DOCUMENT_KINDS = ['prescription', 'lab_report', 'discharge_summary'] as const;

/** A medical document given to a patient by their doctor. Only those two people can open it. */
const patientDocumentSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    appointment: { type: Schema.Types.ObjectId, ref: 'Appointment', required: true },
    kind: { type: String, enum: DOCUMENT_KINDS, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true, select: false },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);
patientDocumentSchema.index({ user: 1, createdAt: -1 });
patientDocumentSchema.index({ appointment: 1, createdAt: -1 });

export const PatientDocument =
  mongoose.models.PatientDocument || mongoose.model('PatientDocument', patientDocumentSchema);
