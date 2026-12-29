import { Appointment } from '../models/Appointment.ts';
import { BloodDonor } from '../models/BloodDonor.ts';
import { getNextSequence } from '../models/Counter.ts';
import { Department } from '../models/Department.ts';
import { Doctor } from '../models/Doctor.ts';
import { Feedback } from '../models/Feedback.ts';
import { MedicineReminder } from '../models/MedicineReminder.ts';
import { PatientDocument } from '../models/PatientDocument.ts';
import { ServiceRequest } from '../models/ServiceRequest.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { emitAppointmentChanged } from '../realtime.ts';
import { hospitalNow } from '../utils/schedule.ts';
import { doctorProfileId, sniffFile, type Actor } from './appointmentService.ts';
import { notifyPatient } from './notificationService.ts';
import { getPublicContentFilter } from './publicContentService.ts';

const MAX_REMINDERS = 20;
const MAX_OPEN_REQUESTS = 5;
const MAX_DOCUMENTS = 20;
/** Documents and plans belong to a visit that is going ahead or has happened. */
const VISIT = ['confirmed', 'checked_in', 'in_consultation', 'completed'];
const notFound = () => new AppError(404, 'NOT_FOUND', 'Record not found.');

/** The appointment, only when this login is the doctor it is booked with. */
async function assignedVisit(actor: Actor, id: string) {
  const a = await Appointment.findOne({ _id: id, doctor: await doctorProfileId(actor), status: { $in: VISIT } });
  if (!a) throw notFound();
  return a;
}

export async function saveCarePlan(
  actor: Actor,
  id: string,
  input: { tests?: string; followUpDate?: string | null; meetingUrl?: string | null }
) {
  const a = await assignedVisit(actor, id);
  if (input.followUpDate && input.followUpDate <= hospitalNow().date) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a future date.', { followUpDate: 'Please choose a future date.' });
  }
  const followUpChanged = input.followUpDate !== undefined && input.followUpDate !== a.followUpDate;
  a.set({ ...input, ...(followUpChanged ? { followUpReminded: false } : {}) });
  await a.save();
  if (followUpChanged && input.followUpDate) await notifyPatient(a, 'follow_up');
  emitAppointmentChanged(id, [String(a.user), actor.id]);
  return { tests: a.tests, followUpDate: a.followUpDate, meetingUrl: a.meetingUrl };
}

export async function addDocument(actor: Actor, id: string, details: { kind: string; title: string }, data: unknown) {
  const contentType = sniffFile(data);
  const a = await assignedVisit(actor, id);
  if ((await PatientDocument.countDocuments({ appointment: id })) >= MAX_DOCUMENTS) {
    throw new AppError(409, 'DOCUMENT_LIMIT', 'This visit already has the maximum number of documents.');
  }
  const saved = await PatientDocument.create({ ...details, user: a.user, appointment: id, contentType, data, uploadedBy: actor.id });
  if (details.kind === 'lab_report' && a.tests !== 'done') await a.set({ tests: 'done' }).save();
  await notifyPatient(a, 'document');
  emitAppointmentChanged(id, [String(a.user), actor.id]);
  return { _id: String(saved._id), kind: saved.kind, title: saved.title, createdAt: saved.createdAt };
}

export async function listVisitDocuments(actor: Actor, id: string) {
  await assignedVisit(actor, id);
  return PatientDocument.find({ appointment: id }).select('kind title createdAt').sort({ createdAt: -1 }).lean();
}

/** For a file added to the wrong patient or in the wrong version. */
export async function removeDocument(actor: Actor, documentId: string) {
  const doc = await PatientDocument.findById(documentId).select('appointment user');
  if (!doc) throw notFound();
  await assignedVisit(actor, String(doc.appointment));
  await doc.deleteOne();
  emitAppointmentChanged(String(doc.appointment), [String(doc.user), actor.id]);
  return { removed: true };
}

export async function listMyDocuments(actor: Actor) {
  const list = await PatientDocument.find({ user: actor.id })
    .select('kind title createdAt appointment')
    .populate({ path: 'appointment', select: 'date referenceId patient.fullName doctor', populate: { path: 'doctor', select: 'name' } })
    .sort({ createdAt: -1 })
    .limit(300)
    .lean<any[]>();
  return list.map((d) => ({
    _id: String(d._id),
    kind: d.kind,
    title: d.title,
    createdAt: d.createdAt,
    visitDate: d.appointment?.date ?? null,
    patientName: d.appointment?.patient?.fullName ?? null,
    doctorName: d.appointment?.doctor?.name ?? null,
  }));
}

export async function openDocument(actor: Actor, documentId: string) {
  const doc = await PatientDocument.findById(documentId).select('+data');
  if (!doc) throw notFound();
  if (String(doc.user) !== actor.id) {
    const doctor = await Doctor.findOne({ user: actor.id }).select('_id').lean<{ _id: unknown }>();
    const treating = actor.role === 'doctor' && doctor && (await Appointment.exists({ _id: doc.appointment, doctor: doctor._id }));
    if (!treating) throw notFound();
  }
  return doc as { contentType: string; data: Buffer };
}

const REMINDER_FIELDS = 'medicine note times startDate endDate';
export const listReminders = (actor: Actor) =>
  MedicineReminder.find({ user: actor.id, endDate: { $gte: hospitalNow().date } }).select(REMINDER_FIELDS).sort({ createdAt: -1 }).lean();

export async function addReminder(actor: Actor, input: { endDate: string } & Record<string, unknown>) {
  if (input.endDate < hospitalNow().date) {
    throw new AppError(400, 'VALIDATION_ERROR', 'The end date has passed.', { endDate: 'The end date has passed.' });
  }
  if ((await listReminders(actor)).length >= MAX_REMINDERS) {
    throw new AppError(409, 'REMINDER_LIMIT', 'You already have the maximum number of reminders.');
  }
  await MedicineReminder.create({ ...input, user: actor.id });
  return listReminders(actor);
}

export async function removeReminder(actor: Actor, id: string) {
  if (!(await MedicineReminder.findOneAndDelete({ _id: id, user: actor.id }))) throw notFound();
  return listReminders(actor);
}

export async function createRequest(actor: Actor, type: 'second_opinion' | 'blood', input: Record<string, any>) {
  const { consentAcknowledged: _agreed, ...data } = input;
  if (data.department && !(await Department.exists({ ...getPublicContentFilter(), _id: data.department }))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a department.', { department: 'Please choose a department.' });
  }
  if (data.neededBy && data.neededBy < hospitalNow().date) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please choose today or later.', { neededBy: 'Please choose today or later.' });
  }
  if ((await ServiceRequest.countDocuments({ user: actor.id, status: { $ne: 'closed' } })) >= MAX_OPEN_REQUESTS) {
    throw new AppError(409, 'REQUEST_LIMIT', 'You already have the maximum number of open requests.');
  }
  const year = hospitalNow().date.slice(0, 4);
  const seq = await getNextSequence(`request_${year}`);
  const saved = await ServiceRequest.create({ ...data, type, user: actor.id, referenceId: `REQ-${year}-${String(seq).padStart(4, '0')}` });
  return { referenceId: saved.referenceId, status: saved.status };
}

export const listMyRequests = (actor: Actor) =>
  ServiceRequest.find({ user: actor.id }).select('-user').populate('department', 'name').sort({ createdAt: -1 }).limit(50).lean();

export const listRequests = () =>
  ServiceRequest.find().populate('department', 'name').populate('user', 'fullName phone').sort({ createdAt: -1 }).limit(200).lean();

export async function setRequestStatus(id: string, status: string) {
  const saved = await ServiceRequest.findByIdAndUpdate(id, { status }, { returnDocument: 'after' }).select('referenceId status');
  if (!saved) throw notFound();
  return saved;
}

export const getMyDonor = (actor: Actor) =>
  BloodDonor.findOne({ user: actor.id }).select('bloodGroup area lastDonationDate -_id').lean();

export async function saveDonor(actor: Actor, input: Record<string, unknown>) {
  const { consentAcknowledged: _agreed, ...data } = input;
  await BloodDonor.findOneAndUpdate(
    { user: actor.id },
    { ...data, consentAcknowledgedAt: new Date() },
    { upsert: true, runValidators: true }
  );
  return getMyDonor(actor);
}

export async function removeDonor(actor: Actor) {
  await BloodDonor.deleteOne({ user: actor.id });
  return null;
}

export const listDonors = () =>
  BloodDonor.find().select('bloodGroup area lastDonationDate').populate('user', 'fullName phone').sort({ bloodGroup: 1, createdAt: -1 }).limit(500).lean();

/** Only after a finished visit, once per visit, and hidden until the hospital approves it. */
export async function leaveFeedback(actor: Actor, id: string, input: { displayName: string; quote: string }) {
  await Feedback.init();
  const a = await Appointment.findOne({ _id: id, user: actor.id, status: 'completed' }).populate({
    path: 'doctor',
    select: 'department',
    populate: { path: 'department', select: 'name' },
  });
  if (!a) throw notFound();
  const both = (en: string) => ({ en, te: en });
  try {
    await Feedback.create({
      appointment: id,
      patientDisplayName: both(input.displayName),
      departmentLabel: a.doctor?.department?.name ?? both('Hospital'),
      quote: both(input.quote),
      patientConsentGiven: true,
      moderationStatus: 'pending',
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      throw new AppError(409, 'FEEDBACK_EXISTS', 'You have already sent feedback for this visit.');
    }
    throw err;
  }
  emitAppointmentChanged(id, [actor.id]);
  return { received: true };
}
