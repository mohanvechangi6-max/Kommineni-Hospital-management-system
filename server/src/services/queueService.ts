import { Appointment } from '../models/Appointment.ts';
import { Doctor } from '../models/Doctor.ts';
import { DoctorAvailability } from '../models/DoctorAvailability.ts';
import { hospitalNow, slotsForDate } from '../utils/schedule.ts';
import { getPublicDoctorFilter } from './publicContentService.ts';

/**
 * Today's outpatient queue, counted from check-ins recorded by staff. Token numbers and counts
 * only: this is public, so it must never carry anything that identifies a patient.
 */
export async function getPublicQueue() {
  const { date } = hospitalNow();
  const [doctors, entries] = await Promise.all([
    Doctor.find(await getPublicDoctorFilter())
      .select('slug name department displayOrder')
      .populate('department', 'name slug')
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean<any[]>(),
    Appointment.find({ date, status: { $in: ['checked_in', 'in_consultation'] } })
      .select('doctor status tokenNumber -_id')
      .lean<any[]>(),
  ]);
  const schedules = await DoctorAvailability.find({ doctor: { $in: doctors.map((d) => d._id) } }).lean<any[]>();
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

  const queues = doctors.flatMap((doctor) => {
    const schedule = schedules.find((s) => String(s.doctor) === String(doctor._id));
    const own = entries.filter((e) => String(e.doctor) === String(doctor._id));
    const onLeave = Boolean(schedule?.leaveDates?.includes(date));
    if (own.length === 0 && !schedule?.days.includes(weekday)) return [];

    const waiting = own.filter((e) => e.status === 'checked_in').length;
    const inRoom = own.filter((e) => e.status === 'in_consultation');
    const status = inRoom.length
      ? 'in_consultation'
      : waiting
        ? 'waiting'
        : onLeave
          ? 'on_leave'
          : slotsForDate(schedule, date).length
            ? 'open'
            : 'closed';
    return [
      {
        doctorId: String(doctor._id),
        doctorSlug: doctor.slug,
        doctorName: doctor.name,
        departmentName: doctor.department?.name ?? null,
        departmentSlug: doctor.department?.slug,
        status,
        currentToken: inRoom.length ? Math.max(...inRoom.map((e) => e.tokenNumber ?? 0)) || null : null,
        waiting,
        // For someone joining now: everyone ahead, at the doctor's usual minutes per patient.
        estimatedWaitMinutes: status === 'closed' || status === 'on_leave' ? null : own.length * (schedule?.slotMinutes ?? 15),
      },
    ];
  });
  return { date, updatedAt: new Date().toISOString(), queues };
}
