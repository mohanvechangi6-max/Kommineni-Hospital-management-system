import mongoose, { Schema } from 'mongoose';

export const REQUEST_TYPES = ['second_opinion', 'blood'] as const;
export const REQUEST_STATUSES = ['received', 'in_review', 'closed'] as const;
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

/** Something a signed-in person asks the hospital desk to arrange. */
const serviceRequestSchema = new Schema(
  {
    referenceId: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: REQUEST_TYPES, required: true },
    department: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    bloodGroup: { type: String, enum: [...BLOOD_GROUPS, null], default: null },
    units: { type: Number, default: null },
    neededBy: { type: String, default: null },
    details: { type: String, required: true, trim: true, maxlength: 1500 },
    status: { type: String, enum: REQUEST_STATUSES, default: 'received' },
  },
  { timestamps: true }
);
serviceRequestSchema.index({ user: 1, createdAt: -1 });
serviceRequestSchema.index({ status: 1, createdAt: -1 });

export const ServiceRequest = mongoose.models.ServiceRequest || mongoose.model('ServiceRequest', serviceRequestSchema);
