import mongoose, { Schema } from 'mongoose';

/** Set by the patient for themselves. Times and dates are hospital-local (IST). */
const medicineReminderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    medicine: { type: String, required: true, trim: true, maxlength: 120 },
    note: { type: String, default: '', trim: true, maxlength: 200 },
    times: { type: [String], required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    // "YYYY-MM-DD HH:mm" of the last reminder, so no time is ever sent twice.
    lastSent: { type: String, default: '' },
  },
  { timestamps: true }
);
medicineReminderSchema.index({ user: 1, createdAt: -1 });
medicineReminderSchema.index({ times: 1, endDate: 1 });

export const MedicineReminder =
  mongoose.models.MedicineReminder || mongoose.model('MedicineReminder', medicineReminderSchema);
