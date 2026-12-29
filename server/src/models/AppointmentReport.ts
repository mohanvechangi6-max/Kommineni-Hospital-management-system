import mongoose, { Schema } from 'mongoose';

/** A medical report attached by the patient. Kept apart so appointment queries never load it. */
const appointmentReportSchema = new Schema(
  {
    appointment: { type: Schema.Types.ObjectId, ref: 'Appointment', required: true, unique: true },
    contentType: { type: String, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const AppointmentReport =
  mongoose.models.AppointmentReport || mongoose.model('AppointmentReport', appointmentReportSchema);
