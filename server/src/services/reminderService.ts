import { Appointment } from '../models/Appointment.ts';
import { MedicineReminder } from '../models/MedicineReminder.ts';
import { Notification } from '../models/Notification.ts';
import { logger } from '../config/logger.ts';
import { emitNotification } from '../realtime.ts';
import { hospitalNow } from '../utils/schedule.ts';
import { notifyPatient } from './notificationService.ts';

const FOLLOW_UP_HOUR = '09:00';
/** A short restart must not swallow a dose reminder, but an old one is no longer useful. */
const CATCH_UP_MINUTES = 10;

/** Sends everything due now. Each record is claimed first, so nothing is sent twice. */
export async function sendDueReminders(now = hospitalNow()) {
  const minutes = Number(now.time.slice(0, 2)) * 60 + Number(now.time.slice(3));
  const due = Array.from({ length: Math.min(CATCH_UP_MINUTES, minutes) + 1 }, (_, i) => {
    const m = minutes - i;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  });
  const reminders = await MedicineReminder.find({
    times: { $in: due },
    startDate: { $lte: now.date },
    endDate: { $gte: now.date },
  }).lean<any[]>();
  let sent = 0;
  for (const r of reminders) {
    const time = r.times.filter((x: string) => due.includes(x)).sort().pop();
    const key = `${now.date} ${time}`;
    // A reminder added at 10:05 for 10:00 starts tomorrow, not straight away.
    const created = new Date(new Date(r.createdAt).getTime() + 330 * 60_000).toISOString().slice(0, 16).replace('T', ' ');
    if (created > key) continue;
    const claimed = await MedicineReminder.updateOne({ _id: r._id, lastSent: { $lt: key } }, { lastSent: key });
    if (!claimed.modifiedCount) continue;
    await Notification.create({ user: r.user, type: 'medicine', text: [r.medicine, r.note].filter(Boolean).join(', '), date: now.date, time });
    emitNotification([String(r.user)], 'medicine');
    sent++;
  }

  if (now.time >= FOLLOW_UP_HOUR) {
    const tomorrow = new Date(Date.parse(now.date) + 86_400_000).toISOString().slice(0, 10);
    const visits = await Appointment.find({ followUpDate: { $gte: now.date, $lte: tomorrow }, followUpReminded: false });
    for (const a of visits) {
      const claimed = await Appointment.updateOne({ _id: a._id, followUpReminded: false }, { followUpReminded: true });
      if (!claimed.modifiedCount) continue;
      await notifyPatient(a, 'follow_up');
      sent++;
    }
  }
  return sent;
}

/** One server process runs this. Several would still be safe, because records are claimed. */
export function startReminders() {
  const run = () => sendDueReminders().catch((err) => logger.error({ err: (err as Error).message }, 'Reminders failed'));
  void run();
  const timer = setInterval(run, 30_000);
  timer.unref();
  return () => clearInterval(timer);
}
