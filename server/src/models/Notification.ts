import mongoose, { Schema } from 'mongoose';

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['booked', 'requested', 'rescheduled', 'cancelled', 'status_changed', 'refund_due', 'document', 'follow_up', 'medicine'],
      required: true,
    },
    appointment: { type: Schema.Types.ObjectId, ref: 'Appointment', default: null },
    referenceId: { type: String, default: '' },
    patientName: { type: String, default: '' },
    // For reminders, which are not about an appointment.
    text: { type: String, default: '', maxlength: 400 },
    date: { type: String, required: true },
    time: { type: String, default: '' },
    status: { type: String, default: '' },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
