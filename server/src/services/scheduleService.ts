import { Appointment } from '../models/Appointment.ts';
import { Doctor } from '../models/Doctor.ts';
import { DoctorAvailability, type DoctorAvailabilityDoc } from '../models/DoctorAvailability.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { emitSlotsChanged } from '../realtime.ts';
import { BOOKING_WINDOW_DAYS, describeSchedule, hospitalNow, slotsForDate, toMinutes, type Schedule } from '../utils/schedule.ts';
import type { ScheduleInput } from '../validators/appointmentValidators.ts';
import { getPublicDoctorFilter, manageableDoctors } from './publicContentService.ts';

interface BookedSlot {
  date: string;
  time: string;
  slotMinutes: number;
}

/** Gives back slots whose online payment was not completed in time. */
export async function releaseExpiredHolds() {
  const expired = { status: 'pending_payment', holdExpiresAt: { $lt: new Date() } };
  const doctors = await Appointment.distinct('doctor', expired);
  if (doctors.length === 0) return;
  await Appointment.updateMany(expired, {
    $set: { status: 'expired', holdsSlot: false },
    $push: { history: { status: 'expired', at: new Date() } },
  });
  doctors.forEach((id) => emitSlotsChanged(String(id)));
}

export async function getBookableDoctor(doctorId: string) {
  const [doctor, schedule] = await Promise.all([
    Doctor.findOne({ _id: doctorId, ...(await getPublicDoctorFilter()) }).lean<{ consultationFeePaise: number | null }>(),
    DoctorAvailability.findOne({ doctor: doctorId }).lean<DoctorAvailabilityDoc>(),
  ]);
  if (!doctor || !schedule) throw new AppError(404, 'DOCTOR_NOT_FOUND', 'This doctor is not available.');
  return { doctor, schedule };
}

// Compares time ranges, so bookings made before a change of slot length still block their time.
function isTaken(time: string, minutes: number, booked: BookedSlot[]): boolean {
  const start = toMinutes(time);
  return booked.some((b) => start < toMinutes(b.time) + b.slotMinutes && toMinutes(b.time) < start + minutes);
}

export async function getSlots(doctorId: string, date: string, ignoreAppointmentId?: string) {
  await releaseExpiredHolds();
  const { schedule } = await getBookableDoctor(doctorId);
  const booked = await Appointment.find({
    doctor: doctorId,
    date,
    holdsSlot: true,
    ...(ignoreAppointmentId ? { _id: { $ne: ignoreAppointmentId } } : {}),
  })
    .select('date time slotMinutes')
    .lean<BookedSlot[]>();
  return slotsForDate(schedule as Schedule, date).map((time) => ({
    time,
    available: !isTaken(time, schedule.slotMinutes, booked),
  }));
}

/** Free slot count for every day patients may book. */
export async function getCalendar(doctorId: string) {
  await releaseExpiredHolds();
  const { schedule } = await getBookableDoctor(doctorId);
  const booked = await Appointment.find({ doctor: doctorId, date: { $gte: hospitalNow().date }, holdsSlot: true })
    .select('date time slotMinutes')
    .lean<BookedSlot[]>();
  return Array.from({ length: BOOKING_WINDOW_DAYS + 1 }, (_, i) => {
    const { date } = hospitalNow(i);
    const sameDay = booked.filter((b) => b.date === date);
    const free = slotsForDate(schedule as Schedule, date).filter((t) => !isTaken(t, schedule.slotMinutes, sameDay));
    return { date, free: free.length };
  });
}

export async function assertSlotFree(doctorId: string, date: string, time: string, ignoreAppointmentId?: string) {
  const slot = (await getSlots(doctorId, date, ignoreAppointmentId)).find((s) => s.time === time);
  if (!slot?.available) {
    throw new AppError(409, 'SLOT_UNAVAILABLE', 'This time is not available. Please choose another.');
  }
}

export async function listSchedules() {
  const [doctors, schedules] = await Promise.all([
    Doctor.find(manageableDoctors())
      .select('name status department')
      .populate('department', 'name')
      .sort({ displayOrder: 1 })
      .lean<any[]>(),
    DoctorAvailability.find().select('-updatedBy').lean<any[]>(),
  ]);
  return doctors.map((doctor) => ({
    doctor,
    schedule: schedules.find((s) => String(s.doctor) === String(doctor._id)) ?? null,
  }));
}

export function getSchedule(doctorId: string) {
  return DoctorAvailability.findOne({ doctor: doctorId }).select('-updatedBy').lean();
}

export async function saveSchedule(doctorId: string, input: ScheduleInput, staffId: string) {
  // The card text is written to the doctor record so it always matches the bookable hours.
  const doctor = await Doctor.findOneAndUpdate(
    { _id: doctorId, ...manageableDoctors() },
    { consultationSchedule: describeSchedule(input) }
  );
  if (!doctor) throw new AppError(404, 'NOT_FOUND', 'Doctor not found.');
  const saved = await DoctorAvailability.findOneAndUpdate(
    { doctor: doctorId },
    { ...input, updatedBy: staffId },
    { returnDocument: 'after', upsert: true, runValidators: true }
  ).select('-updatedBy');
  emitSlotsChanged(doctorId);
  // Existing bookings are kept; the caller is told how many now fall outside the new hours.
  const upcoming = await Appointment.find({ doctor: doctorId, date: { $gte: hospitalNow().date }, holdsSlot: true })
    .select('date time')
    .lean<BookedSlot[]>();
  const outside = upcoming.filter(
    (a) =>
      input.leaveDates.includes(a.date) ||
      !input.days.includes(new Date(`${a.date}T00:00:00Z`).getUTCDay()) ||
      !input.sessions.some((s) => a.time >= s.start && a.time < s.end)
  ).length;
  return { schedule: saved, bookingsOutsideHours: outside };
}
