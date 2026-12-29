import mongoose, { Schema } from 'mongoose';
import { BLOOD_GROUPS } from './ServiceRequest.ts';

/** A volunteer donor. Contact details are for the hospital desk only and never public. */
const bloodDonorSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    area: { type: String, required: true, trim: true, maxlength: 120 },
    lastDonationDate: { type: String, default: null },
    consentAcknowledgedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

export const BloodDonor = mongoose.models.BloodDonor || mongoose.model('BloodDonor', bloodDonorSchema);
