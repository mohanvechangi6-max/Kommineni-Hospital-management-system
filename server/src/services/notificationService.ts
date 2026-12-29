import type { AppointmentDoc } from '../models/Appointment.ts';
import { Doctor } from '../models/Doctor.ts';
import { Notification } from '../models/Notification.ts';
import { User } from '../models/User.ts';
import { PERMISSIONS, ROLES, roleManagesHospitalWide } from '../config/permissions.ts';
import { logger } from '../config/logger.ts';
import { emitAppointmentChanged, emitNotification, emitSlotsChanged } from '../realtime.ts';

const DESK_ROLES = Object.values(ROLES).filter((r) => roleManagesHospitalWide(r, PERMISSIONS.APPOINTMENTS_MANAGE));

export type NotificationType = 'booked' | 'requested' | 'rescheduled' | 'cancelled' | 'status_changed' | 'refund_due' | 'document' | 'follow_up';

/**
 * Tells the desk, the assigned doctor and the patient about a change, except whoever made it.
 * A failure here is logged and never undoes the booking itself.
 */
export async function announce(appointment: AppointmentDoc, type: NotificationType, actorId: string | null) {
  try {
    const doctorId = String((appointment.doctor as any)._id ?? appointment.doctor);
    const [doctor, desk] = await Promise.all([
      Doctor.findById(doctorId).select('user').lean<{ user?: unknown }>(),
      User.find({ role: { $in: DESK_ROLES }, status: 'active' }).select('_id').lean<{ _id: unknown }[]>(),
    ]);
    const doctorUser = doctor?.user ? [String(doctor.user)] : [];
    const recipients = [...new Set([...desk.map((u) => String(u._id)), ...doctorUser, String(appointment.user)])].filter(
      (id) => id !== actorId
    );

    await Notification.insertMany(
      recipients.map((user) => ({
        user,
        type,
        appointment: appointment._id,
        referenceId: appointment.referenceId,
        patientName: appointment.patient!.fullName,
        date: appointment.date,
        time: appointment.time,
        status: appointment.status,
      }))
    );
    emitNotification(recipients, type);
    emitAppointmentChanged(String(appointment._id), [...doctorUser, String(appointment.user)]);
    emitSlotsChanged(doctorId);
  } catch (err) {
    logger.error({ err: (err as Error).message, appointment: String(appointment._id) }, 'Notification failed');
  }
}

/** A message for the patient only: a new document or the next visit. */
export async function notifyPatient(appointment: AppointmentDoc, type: 'document' | 'follow_up') {
  try {
    await Notification.create({
      user: appointment.user,
      type,
      appointment: appointment._id,
      referenceId: appointment.referenceId,
      patientName: appointment.patient!.fullName,
      date: type === 'follow_up' ? appointment.followUpDate : appointment.date,
      time: type === 'follow_up' ? '' : appointment.time,
    });
    emitNotification([String(appointment.user)], type);
  } catch (err) {
    logger.error({ err: (err as Error).message, appointment: String(appointment._id) }, 'Notification failed');
  }
}

export async function listNotifications(userId: string) {
  const [items, unread] = await Promise.all([
    Notification.find({ user: userId }).select('-user').sort({ createdAt: -1 }).limit(20).lean(),
    Notification.countDocuments({ user: userId, readAt: null }),
  ]);
  return { items, unread };
}

export async function markAllRead(userId: string) {
  await Notification.updateMany({ user: userId, readAt: null }, { readAt: new Date() });
  return { unread: 0 };
}
