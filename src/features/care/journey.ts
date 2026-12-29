import type { AppointmentDto } from '../../services/api';
import { hospitalDate } from '../../utils/format';

export const JOURNEY_STEPS = ['appointment', 'checkIn', 'consultation', 'tests', 'followUp'] as const;
export type StepState = 'done' | 'current' | 'upcoming' | 'skipped';

const ARRIVED = ['checked_in', 'in_consultation', 'completed'];
export const IN_PROGRESS = ['requested', 'confirmed', 'checked_in', 'in_consultation'];

/** Built only from what the hospital desk and the doctor have recorded. */
export function journeyStates(a: AppointmentDto): Record<(typeof JOURNEY_STEPS)[number], StepState> {
  const booked = a.status !== 'requested' && a.status !== 'pending_payment';
  const finished = a.status === 'completed';
  return {
    appointment: booked ? 'done' : 'current',
    checkIn: ARRIVED.includes(a.status) ? 'done' : booked ? 'current' : 'upcoming',
    consultation: finished ? 'done' : ['checked_in', 'in_consultation'].includes(a.status) ? 'current' : 'upcoming',
    tests: a.tests === 'done' ? 'done' : a.tests === 'ordered' ? 'current' : finished ? 'skipped' : 'upcoming',
    followUp: a.followUpDate ? (a.followUpDate < hospitalDate() ? 'done' : 'current') : finished ? 'skipped' : 'upcoming',
  };
}

/** The visit a patient most likely wants to follow: the next one, or else the latest finished one. */
export function currentVisit(list: AppointmentDto[] = []): AppointmentDto | null {
  const today = hospitalDate();
  const byTime = (a: AppointmentDto, b: AppointmentDto) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
  const next = list.filter((a) => IN_PROGRESS.includes(a.status) && a.date >= today).sort(byTime)[0];
  const recent = list.filter((a) => a.status === 'completed' && (a.date >= hospitalDate(-30) || (a.followUpDate ?? '') >= today));
  return next ?? recent.sort(byTime).pop() ?? null;
}
