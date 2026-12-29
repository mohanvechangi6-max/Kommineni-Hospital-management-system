import { Appointment, type AppointmentDoc, type AppointmentStatus } from '../models/Appointment.ts';
import { AppointmentReport } from '../models/AppointmentReport.ts';
import { getNextSequence } from '../models/Counter.ts';
import { Feedback } from '../models/Feedback.ts';
import { Doctor } from '../models/Doctor.ts';
import { env } from '../config/env.ts';
import { PERMISSIONS, ROLES, roleManagesHospitalWide, type Role } from '../config/permissions.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { emitAppointmentChanged, emitSlotsChanged } from '../realtime.ts';
import { escapeRegex } from '../utils/response.ts';
import { hospitalNow, isFuture } from '../utils/schedule.ts';
import type { AppointmentFilter, BookingInput } from '../validators/appointmentValidators.ts';
import { announce, type NotificationType } from './notificationService.ts';
import * as gateway from './paymentGateway.ts';
import { assertSlotFree, getBookableDoctor, releaseExpiredHolds } from './scheduleService.ts';

const MAX_UPCOMING_PER_ACCOUNT = 5;
const PAYMENT_HOLD_MS = 15 * 60 * 1000;
const PAGE_SIZE = 20;
const ACTIVE: AppointmentStatus[] = ['pending_payment', 'requested', 'confirmed'];
const MEETING_OPEN: AppointmentStatus[] = ['confirmed', 'checked_in', 'in_consultation'];
const CHANGEABLE: AppointmentStatus[] = ['requested', 'confirmed'];

export interface Actor {
  id: string;
  role: Role;
}

const WITH_DOCTOR = {
  path: 'doctor',
  select: 'name designation department user',
  populate: { path: 'department', select: 'name' },
};

const isDuplicate = (err: unknown) => (err as { code?: number }).code === 11000;
const slotTaken = () => new AppError(409, 'SLOT_TAKEN', 'Someone just booked this time. Please choose another.');
const notFound = () => new AppError(404, 'NOT_FOUND', 'Appointment not found.');
const isDesk = (actor: Actor) => roleManagesHospitalWide(actor.role, PERMISSIONS.APPOINTMENTS_MANAGE);

async function toView(appointment: any) {
  const a = appointment.toObject ? appointment.toObject() : appointment;
  const { user: _login, ...doctor } = a.doctor ?? {};
  return {
    _id: String(a._id),
    referenceId: a.referenceId,
    doctor: a.doctor ? doctor : null,
    patient: a.patient,
    consultationType: a.consultationType,
    reason: a.reason,
    date: a.date,
    time: a.time,
    tokenNumber: a.tokenNumber ?? null,
    status: a.status,
    statusNote: a.statusNote,
    tests: a.tests ?? 'none',
    followUpDate: a.followUpDate ?? null,
    meetingUrl: MEETING_OPEN.includes(a.status) ? (a.meetingUrl ?? null) : null,
    payment: { method: a.payment.method, status: a.payment.status, amountPaise: a.payment.amountPaise },
    holdExpiresAt: a.holdExpiresAt,
    hasReport: Boolean(await AppointmentReport.exists({ appointment: a._id })),
    canCancel: ACTIVE.includes(a.status) && isFuture(a.date, a.time),
    canReschedule: CHANGEABLE.includes(a.status) && isFuture(a.date, a.time),
    createdAt: a.createdAt,
  };
}
/** The hospital desk arranges visits but does not join them. */
async function toDeskView(appointment: any) {
  const { meetingUrl: _private, ...view } = await toView(appointment);
  return view;
}
const toViews = (list: any[]) => Promise.all(list.map(toView));

function checkoutDetails(a: AppointmentDoc) {
  return {
    keyId: env.RAZORPAY_KEY_ID,
    orderId: a.payment!.orderId,
    amountPaise: a.payment!.amountPaise,
    currency: 'INR',
  };
}

export async function book(actor: Actor, input: BookingInput) {
  // Unique indexes must exist before the first booking.
  await Appointment.init();
  const { doctor, schedule } = await getBookableDoctor(input.doctorId);
  if (!schedule.consultationTypes.includes(input.consultationType)) {
    throw new AppError(400, 'CONSULTATION_TYPE_UNAVAILABLE', 'This doctor does not offer this consultation type.');
  }
  await assertSlotFree(input.doctorId, input.date, input.time);

  const upcoming = await Appointment.countDocuments({
    user: actor.id,
    status: { $in: ACTIVE },
    date: { $gte: hospitalNow().date },
  });
  if (upcoming >= MAX_UPCOMING_PER_ACCOUNT) {
    throw new AppError(409, 'BOOKING_LIMIT', 'You already have the maximum number of upcoming appointments.');
  }

  // The fee always comes from the doctor's record, never from the browser.
  const amountPaise = doctor.consultationFeePaise ?? null;
  const online = input.paymentMethod === 'online';
  if (online && (!gateway.onlinePaymentsEnabled() || !amountPaise)) {
    throw new AppError(400, 'ONLINE_PAYMENT_UNAVAILABLE', 'Online payment is not available for this booking.');
  }

  const status: AppointmentStatus = online ? 'pending_payment' : schedule.requiresApproval ? 'requested' : 'confirmed';
  const year = hospitalNow().date.slice(0, 4);
  const seq = await getNextSequence(`appointment_${year}`);
  let saved: any;
  try {
    saved = await Appointment.create({
      referenceId: `APT-${year}-${String(seq).padStart(4, '0')}`,
      user: actor.id,
      doctor: input.doctorId,
      patient: input.patient,
      consultationType: input.consultationType,
      reason: input.reason,
      date: input.date,
      time: input.time,
      slotMinutes: schedule.slotMinutes,
      status,
      holdExpiresAt: online ? new Date(Date.now() + PAYMENT_HOLD_MS) : null,
      payment: {
        method: input.paymentMethod,
        status: online ? 'pending' : amountPaise === 0 ? 'not_required' : 'due_at_hospital',
        amountPaise,
      },
      consentAcknowledgedAt: new Date(),
      history: [{ status, by: actor.id }],
    });
  } catch (err) {
    throw isDuplicate(err) ? slotTaken() : err;
  }

  if (online) {
    try {
      saved.payment.orderId = await gateway.createOrder(amountPaise!, saved.referenceId);
      await saved.save();
    } catch (err) {
      await Appointment.deleteOne({ _id: saved._id, status: 'pending_payment' });
      throw err;
    }
    emitSlotsChanged(input.doctorId);
  } else {
    await announce(saved, status === 'requested' ? 'requested' : 'booked', actor.id);
  }

  await saved.populate(WITH_DOCTOR);
  return { appointment: await toView(saved), checkout: online ? checkoutDetails(saved) : null };
}

/** Lets a patient return to an unfinished online payment while the slot is still held. */
export async function getCheckout(actor: Actor, id: string) {
  await releaseExpiredHolds();
  const a = await Appointment.findOne({ _id: id, user: actor.id, status: 'pending_payment' });
  if (!a?.payment.orderId) throw new AppError(409, 'PAYMENT_NOT_PENDING', 'This payment is no longer open.');
  return checkoutDetails(a);
}

/** Records a payment that Razorpay has confirmed. Safe to call more than once for one payment. */
async function settlePayment(orderId: string, paymentId: string) {
  const current = await Appointment.findOne({ 'payment.orderId': orderId });
  if (!current) throw notFound();
  if (current.payment.paymentId) return current;

  const { schedule } = await getBookableDoctor(String(current.doctor)).catch(() => ({ schedule: null }));
  const status: AppointmentStatus = !schedule || schedule.requiresApproval ? 'requested' : 'confirmed';
  const paid = { 'payment.status': 'paid', 'payment.paymentId': paymentId };

  let updated: any = null;
  try {
    // "expired" is included: a payment that arrives late still gets the slot if nobody took it.
    updated = await Appointment.findOneAndUpdate(
      { _id: current._id, status: { $in: ['pending_payment', 'expired'] }, 'payment.paymentId': { $exists: false } },
      { $set: { ...paid, status, holdsSlot: true, holdExpiresAt: null }, $push: { history: { status, at: new Date() } } },
      { returnDocument: 'after' }
    );
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  if (updated) {
    await announce(updated, status === 'requested' ? 'requested' : 'booked', null);
    return updated;
  }

  // Money arrived but the booking is cancelled or its slot is gone: staff must refund it.
  const refund = await Appointment.findOneAndUpdate(
    { _id: current._id, 'payment.paymentId': { $exists: false } },
    { $set: { ...paid, 'payment.status': 'refund_due' } },
    { returnDocument: 'after' }
  );
  if (refund) await announce(refund, 'refund_due', null);
  return refund ?? (await Appointment.findById(current._id));
}

export async function verifyPayment(
  actor: Actor,
  id: string,
  proof: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
) {
  const a = await Appointment.findOne({ _id: id, user: actor.id });
  if (!a) throw notFound();
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = proof;
  if (a.payment.orderId !== orderId || !gateway.checkoutSignatureValid(orderId, paymentId, signature)) {
    throw new AppError(400, 'PAYMENT_NOT_VERIFIED', 'The payment could not be verified.');
  }
  if (!(await gateway.paymentIsCaptured(orderId, paymentId, a.payment.amountPaise))) {
    throw new AppError(409, 'PAYMENT_NOT_CAPTURED', 'The payment has not been completed.');
  }
  const settled = await settlePayment(orderId, paymentId);
  return toView(await settled.populate(WITH_DOCTOR));
}

export async function handleWebhook(rawBody: Buffer, signature: string) {
  if (!gateway.webhookSignatureValid(rawBody, signature)) {
    throw new AppError(400, 'INVALID_SIGNATURE', 'Webhook signature is invalid.');
  }
  const event = JSON.parse(rawBody.toString('utf8'));
  const payment = event?.payload?.payment?.entity;
  if (event?.event === 'payment.captured' && payment?.order_id) {
    const a = await Appointment.findOne({ 'payment.orderId': payment.order_id });
    if (a && payment.amount === a.payment.amountPaise && payment.currency === 'INR') {
      await settlePayment(payment.order_id, payment.id);
    }
  }
  return { received: true };
}

export async function listMine(actor: Actor) {
  await releaseExpiredHolds();
  const list = await Appointment.find({ user: actor.id }).populate(WITH_DOCTOR).sort({ date: -1, time: -1 }).limit(100).lean<any[]>();
  const reviewed = (await Feedback.distinct('appointment', { appointment: { $in: list.map((a) => a._id) } })).map(String);
  return Promise.all(
    list.map(async (a) => ({
      ...(await toView(a)),
      hasFeedback: reviewed.includes(String(a._id)),
      // How many people the doctor will see before this patient.
      patientsAhead:
        a.status === 'checked_in'
          ? await Appointment.countDocuments({
              doctor: a.doctor?._id,
              date: a.date,
              $or: [{ status: 'in_consultation' }, { status: 'checked_in', tokenNumber: { $lt: a.tokenNumber } }],
            })
          : null,
      slotMinutes: a.slotMinutes,
    }))
  );
}

async function doctorProfileId(actor: Actor): Promise<string> {
  const doctor =
    actor.role === ROLES.DOCTOR ? await Doctor.findOne({ user: actor.id }).select('_id').lean<{ _id: unknown }>() : null;
  if (!doctor) throw new AppError(403, 'NO_DOCTOR_PROFILE', 'This login is not linked to a doctor profile.');
  return String(doctor._id);
}
export { doctorProfileId };

/** Who may open one appointment: its owner, the hospital desk, or the assigned doctor. */
async function accessible(actor: Actor, id: string) {
  const a = await Appointment.findById(id).populate(WITH_DOCTOR);
  if (!a) throw notFound();
  const relation =
    String(a.user) === actor.id
      ? 'owner'
      : isDesk(actor)
        ? 'desk'
        : actor.role === ROLES.DOCTOR && String(a.doctor?.user ?? '') === actor.id
          ? 'doctor'
          : null;
  // The same answer as a missing record, so ids reveal nothing.
  if (!relation) throw notFound();
  return { a, relation };
}

export async function getForSlip(actor: Actor, id: string) {
  const { a } = await accessible(actor, id);
  if (['pending_payment', 'expired', 'rejected', 'cancelled'].includes(a.status)) {
    throw new AppError(409, 'NO_SLIP', 'There is no slip for this appointment.');
  }
  return toView(a);
}

const FILE_SIGNATURES: [string, number[]][] = [
  ['application/pdf', [0x25, 0x50, 0x44, 0x46]],
  ['image/jpeg', [0xff, 0xd8, 0xff]],
  ['image/png', [0x89, 0x50, 0x4e, 0x47]],
];

/** The type comes from the file's own bytes, not from what the browser claims. */
export function sniffFile(data: unknown): string {
  const contentType =
    Buffer.isBuffer(data) && FILE_SIGNATURES.find(([, bytes]) => bytes.every((b, i) => data[i] === b))?.[0];
  if (!contentType) throw new AppError(400, 'INVALID_FILE', 'Please upload a PDF, JPG or PNG file.');
  return contentType;
}

export async function attachReport(actor: Actor, id: string, data: unknown) {
  const contentType = sniffFile(data);
  const a = await Appointment.findOne({ _id: id, user: actor.id, status: { $in: ACTIVE } });
  if (!a) throw notFound();
  await AppointmentReport.findOneAndUpdate({ appointment: id }, { contentType, data }, { upsert: true });
  return { hasReport: true };
}

export async function getReport(actor: Actor, id: string) {
  const { relation } = await accessible(actor, id);
  // Medical documents are for the patient and the treating doctor, not the desk.
  if (relation === 'desk') throw new AppError(403, 'FORBIDDEN', 'Only the assigned doctor can open medical reports.');
  const report = await AppointmentReport.findOne({ appointment: id });
  if (!report) throw notFound();
  return report as { contentType: string; data: Buffer };
}

/** Cancelling a paid booking marks the money as owed back. */
const releaseUpdate = (status: AppointmentStatus, actorId: string, note = '') => [
  {
    $set: {
      status,
      statusNote: { $literal: note },
      holdsSlot: false,
      holdExpiresAt: null,
      'payment.status': { $cond: [{ $eq: ['$payment.status', 'paid'] }, 'refund_due', '$payment.status'] },
      history: { $concatArrays: ['$history', [{ status, by: actorId, at: '$$NOW', note: { $literal: note } }]] },
    },
  },
];

export async function cancelMine(actor: Actor, id: string) {
  const current = await Appointment.findOne({ _id: id, user: actor.id });
  if (!current) throw notFound();
  const updated = isFuture(current.date, current.time)
    ? await Appointment.findOneAndUpdate(
        { _id: id, user: actor.id, status: { $in: ACTIVE }, date: current.date, time: current.time },
        releaseUpdate('cancelled', actor.id),
        { returnDocument: 'after', updatePipeline: true }
      ).populate(WITH_DOCTOR)
    : null;
  if (!updated) throw new AppError(409, 'CANNOT_CANCEL', 'This appointment can no longer be cancelled online.');
  if (current.status === 'pending_payment') {
    emitSlotsChanged(String(current.doctor));
    emitAppointmentChanged(id, [actor.id]);
  } else {
    await announce(updated, 'cancelled', actor.id);
  }
  return toView(updated);
}

export async function reschedule(actor: Actor, id: string, date: string, time: string) {
  const { a, relation } = await accessible(actor, id);
  const refuse = () => new AppError(409, 'CANNOT_RESCHEDULE', 'This appointment can no longer be rescheduled.');
  if (relation === 'doctor') throw new AppError(403, 'FORBIDDEN', 'Please ask the hospital desk to reschedule.');
  if (!CHANGEABLE.includes(a.status) || !isFuture(a.date, a.time)) throw refuse();
  const doctorId = String(a.doctor?._id);
  const { schedule } = await getBookableDoctor(doctorId);
  await assertSlotFree(doctorId, date, time, id);

  const status = relation === 'desk' ? a.status : schedule.requiresApproval ? 'requested' : 'confirmed';
  let updated: any;
  try {
    // One atomic update moves the booking; the unique index refuses a slot taken meanwhile.
    updated = await Appointment.findOneAndUpdate(
      { _id: id, status: a.status, date: a.date, time: a.time },
      {
        $set: { date, time, status, slotMinutes: schedule.slotMinutes },
        $push: { history: { status, by: actor.id, at: new Date(), note: `Moved from ${a.date} ${a.time}` } },
      },
      { returnDocument: 'after' }
    ).populate(WITH_DOCTOR);
  } catch (err) {
    throw isDuplicate(err) ? slotTaken() : err;
  }
  if (!updated) throw refuse();
  await announce(updated, 'rescheduled', actor.id);
  return relation === 'desk' ? toDeskView(updated) : toView(updated);
}

const TRANSITIONS: Record<'desk' | 'doctor', Partial<Record<AppointmentStatus, AppointmentStatus[]>>> = {
  desk: {
    requested: ['confirmed', 'rejected', 'cancelled'],
    confirmed: ['checked_in', 'no_show', 'cancelled'],
    checked_in: ['completed', 'no_show'],
    no_show: ['checked_in'],
  },
  doctor: {
    confirmed: ['in_consultation', 'no_show'],
    checked_in: ['in_consultation', 'no_show'],
    in_consultation: ['completed'],
  },
};

export async function changeStatus(actor: Actor, id: string, next: AppointmentStatus, note: string) {
  const { a, relation } = await accessible(actor, id);
  const as = isDesk(actor) ? 'desk' : relation === 'doctor' ? 'doctor' : null;
  if (!as) throw notFound();
  if (!TRANSITIONS[as][a.status as AppointmentStatus]?.includes(next)) {
    throw new AppError(409, 'INVALID_STATUS_CHANGE', `An appointment cannot go from "${a.status}" to "${next}" here.`);
  }
  const releases = next === 'rejected' || next === 'cancelled';
  // The first time a patient joins the queue they get the doctor's next number for that day.
  const joinsQueue = (next === 'checked_in' || next === 'in_consultation') && !a.tokenNumber;
  const token = joinsQueue ? { tokenNumber: await getNextSequence(`token:${String(a.doctor?._id ?? a.doctor)}:${a.date}`) } : {};
  const updated = await Appointment.findOneAndUpdate(
    { _id: id, status: a.status },
    releases
      ? releaseUpdate(next, actor.id, note)
      : { $set: { status: next, statusNote: note, ...token }, $push: { history: { status: next, by: actor.id, at: new Date(), note } } },
    { returnDocument: 'after', updatePipeline: releases }
  ).populate(WITH_DOCTOR);
  if (!updated) throw new AppError(409, 'INVALID_STATUS_CHANGE', 'Someone else just updated this appointment.');
  await announce(updated, (next === 'cancelled' ? 'cancelled' : 'status_changed') as NotificationType, actor.id);
  return as === 'desk' ? toDeskView(updated) : toView(updated);
}

export async function recordPayment(actor: Actor, id: string, next: 'paid' | 'refunded') {
  if (next === 'refunded' && !roleManagesHospitalWide(actor.role, PERMISSIONS.STAFF_MANAGE)) {
    throw new AppError(403, 'FORBIDDEN', 'Only a hospital administrator can record a refund.');
  }
  const updated = await Appointment.findOneAndUpdate(
    { _id: id, 'payment.status': next === 'paid' ? 'due_at_hospital' : 'refund_due' },
    { $set: { 'payment.status': next }, $push: { history: { status: `payment_${next}`, by: actor.id, at: new Date() } } },
    { returnDocument: 'after' }
  ).populate(WITH_DOCTOR);
  if (!updated) throw new AppError(409, 'INVALID_STATUS_CHANGE', 'This payment cannot be changed that way.');
  emitAppointmentChanged(id, [String(updated.user)]);
  return toDeskView(updated);
}

/** Search for the desk, or for one doctor's own patients when doctorId is given. */
export async function search(filter: AppointmentFilter, doctorId?: string) {
  await releaseExpiredHolds();
  const query: Record<string, any> = {};
  if (doctorId) {
    query.doctor = doctorId;
    query.status = { $nin: ['pending_payment', 'expired'] };
  } else if (filter.doctor || filter.department) {
    query.doctor = {
      $in: await Doctor.distinct('_id', {
        ...(filter.doctor ? { _id: filter.doctor } : {}),
        ...(filter.department ? { department: filter.department } : {}),
      }),
    };
  }
  if (filter.status) query.status = filter.status;
  if (filter.from || filter.to) {
    query.date = { ...(filter.from ? { $gte: filter.from } : {}), ...(filter.to ? { $lte: filter.to } : {}) };
  }
  if (filter.q) {
    const rx = new RegExp(escapeRegex(filter.q), 'i');
    const digits = filter.q.replace(/\D/g, '');
    query.$or = [
      { 'patient.fullName': rx },
      { referenceId: rx },
      ...(digits.length >= 4 ? [{ 'patient.phone': new RegExp(digits) }] : []),
    ];
  }
  const [list, total] = await Promise.all([
    Appointment.find(query)
      .populate(WITH_DOCTOR)
      .sort({ date: 1, time: 1 })
      .skip((filter.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Appointment.countDocuments(query),
  ]);
  return { items: await (doctorId ? toViews(list) : Promise.all(list.map(toDeskView))), total, page: filter.page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
