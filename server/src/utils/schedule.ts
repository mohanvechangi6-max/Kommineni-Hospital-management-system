export const BOOKING_WINDOW_DAYS = 30;

export interface Schedule {
  days: number[];
  sessions: { start: string; end: string }[];
  slotMinutes: number;
  leaveDates?: string[];
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Current date and time at the hospital (IST has no daylight saving). */
export function hospitalNow(offsetDays = 0): { date: string; time: string } {
  const iso = new Date(Date.now() + IST_OFFSET_MS + offsetDays * 86_400_000).toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
}

export function isFuture(date: string, time: string): boolean {
  const now = hospitalNow();
  return date > now.date || (date === now.date && time > now.time);
}

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Start times a doctor offers on a date, excluding times already past. */
export function slotsForDate(schedule: Schedule | null | undefined, date: string): string[] {
  if (!schedule || date < hospitalNow().date || date > hospitalNow(BOOKING_WINDOW_DAYS).date) return [];
  if (schedule.leaveDates?.includes(date)) return [];
  if (!schedule.days.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return [];

  const slots = new Set<string>();
  for (const { start, end } of schedule.sessions) {
    for (let m = toMinutes(start); m + schedule.slotMinutes <= toMinutes(end); m += schedule.slotMinutes) {
      slots.add(toTime(m));
    }
  }
  return [...slots].filter((time) => isFuture(date, time)).sort();
}

const DAY_NAMES = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  te: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
};

/** Text shown on the doctor's card, always in step with the bookable hours. */
export function describeSchedule({ days, sessions }: Pick<Schedule, 'days' | 'sessions'>) {
  if (days.length === 0 || sessions.length === 0) {
    return { en: 'Contact the hospital desk for timings', te: 'సమయాల కోసం ఆసుపత్రి డెస్క్‌ను సంప్రదించండి' };
  }
  const hours = sessions.map((s) => `${s.start}–${s.end}`).join(', ');
  const text = (lang: 'en' | 'te') =>
    `${days.length === 7 ? { en: 'Every day', te: 'ప్రతిరోజూ' }[lang] : [...days].sort().map((d) => DAY_NAMES[lang][d]).join(', ')} · ${hours}`;
  return { en: text('en'), te: text('te') };
}
