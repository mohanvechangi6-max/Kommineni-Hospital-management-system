import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useWatchSlots } from '../../hooks/useRealtime';
import { fetchCalendar, fetchSlots, type SlotDto } from '../../services/api';
import { formatKolkataDate, formatTime } from '../../utils/format';

interface SlotPickerProps {
  doctorId: string;
  date: string;
  time: string;
  onChange: (date: string, time: string) => void;
}

const PERIODS: [string, (time: string) => boolean][] = [
  ['morning', (t) => t < '12:00'],
  ['afternoon', (t) => t >= '12:00' && t < '17:00'],
  ['evening', (t) => t >= '17:00'],
];
const NAV =
  'w-10 h-10 inline-flex items-center justify-center rounded-md border border-[#B3CECB] text-[#0B3C49] hover:border-[#0F766E] disabled:opacity-40 cursor-pointer disabled:cursor-default';

/** Calendar and times come from the doctor's saved schedule and update as others book. */
export function SlotPicker({ doctorId, date, time, onChange }: SlotPickerProps) {
  const { t } = useTranslation();
  useWatchSlots(doctorId);
  const calendar = useQuery({
    queryKey: ['calendar', doctorId],
    queryFn: () => fetchCalendar(doctorId),
    refetchInterval: 60_000,
  });
  const slots = useQuery({
    queryKey: ['slots', doctorId, date],
    queryFn: () => fetchSlots(doctorId, date),
    enabled: Boolean(date),
    refetchInterval: 30_000,
  });
  const days = calendar.data ?? [];
  const firstFree = days.find((d) => d.free > 0)?.date;
  const [pickedMonth, setMonth] = useState('');
  const months = [...new Set(days.map((d) => d.date.slice(0, 7)))];
  const month = pickedMonth || (date || firstFree || days[0]?.date || '').slice(0, 7);
  const monthIndex = months.indexOf(month);

  useEffect(() => {
    if (!date && firstFree) onChange(firstFree, '');
  }, [date, firstFree, onChange]);

  // Someone else took the chosen time.
  const lost = Boolean(time && slots.data && !slots.data.some((s) => s.time === time && s.available));
  useEffect(() => {
    if (lost) onChange(date, '');
  }, [lost, date, onChange]);

  if (calendar.isError) {
    return (
      <div role="alert" className="text-sm text-[#B42318]">
        {t('states.errorBody')}{' '}
        <button
          type="button"
          onClick={() => void calendar.refetch()}
          className="font-semibold underline cursor-pointer"
        >
          {t('states.retry')}
        </button>
      </div>
    );
  }
  if (!calendar.data) return <div aria-busy="true" className="h-[340px] rounded-lg bg-page animate-pulse" />;
  if (!firstFree) return <p className="text-sm text-[#45606A]">{t('booking.fullyBooked')}</p>;

  const locale = 'en-IN';
  const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
  const offset = new Date(`${month}-01T00:00:00Z`).getUTCDay();
  const [year, monthNumber] = month.split('-').map(Number);
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  return (
    <div className="@container">
      <div className="grid grid-cols-1 @xl:grid-cols-2 gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              aria-label={t('booking.previousMonth')}
              disabled={monthIndex <= 0}
              onClick={() => setMonth(months[monthIndex - 1])}
              className={NAV}
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <p aria-live="polite" className="font-semibold text-[#0B3C49]">
              {format(`${month}-01`, { month: 'long', year: 'numeric' })}
            </p>
            <button
              type="button"
              aria-label={t('booking.nextMonth')}
              disabled={monthIndex >= months.length - 1}
              onClick={() => setMonth(months[monthIndex + 1])}
              className={NAV}
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} aria-hidden="true" className="py-1 text-xs font-medium text-[#45606A]">
                {format(`2023-01-0${i + 1}`, { weekday: 'short' })}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: dayCount }, (_, i) => {
              const iso = `${month}-${String(i + 1).padStart(2, '0')}`;
              const free = days.find((d) => d.date === iso)?.free ?? 0;
              const chosen = iso === date;
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={free === 0}
                  aria-pressed={chosen}
                  aria-label={`${formatKolkataDate(iso)}, ${t('booking.freeSlots', { count: free })}`}
                  onClick={() => onChange(iso, '')}
                  className={`min-h-[46px] rounded-md flex flex-col items-center justify-center leading-tight tabular-nums ${
                    chosen
                      ? 'bg-[#0F766E] text-white cursor-pointer'
                      : free === 0
                        ? 'text-[#8AA5A8]'
                        : 'bg-[#D6F0EC]/60 text-[#0B3C49] hover:bg-[#D6F0EC] cursor-pointer'
                  }`}
                >
                  <span className="text-sm font-semibold">{i + 1}</span>
                  {free > 0 && <span className="text-[11px]">{free}</span>}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-[#45606A]">{t('booking.calendarHint')}</p>
        </div>

        <div className="space-y-4">
          <p className="font-semibold text-[#0B3C49]">{date && formatKolkataDate(date)}</p>
          {slots.isError ? (
            <p role="alert" className="text-sm text-[#B42318]">
              {t('states.errorBody')}
            </p>
          ) : !slots.data ? (
            <div aria-busy="true" className="h-40 rounded-lg bg-page animate-pulse" />
          ) : !slots.data.some((s) => s.available) ? (
            <p className="text-sm text-[#45606A]">{t('booking.noSlots')}</p>
          ) : (
            PERIODS.map(([period, matches]) => {
              const list = slots.data.filter((s: SlotDto) => matches(s.time));
              if (list.length === 0) return null;
              return (
                <fieldset key={period}>
                  <legend className="mb-2 text-sm font-medium text-[#45606A]">{t(`booking.periods.${period}`)}</legend>
                  <div className="grid grid-cols-3 @md:grid-cols-4 @xl:grid-cols-3 gap-2">
                    {list.map((slot) => (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        aria-pressed={time === slot.time}
                        onClick={() => onChange(date, slot.time)}
                        className={`min-h-[42px] rounded-md border text-sm font-medium tabular-nums transition-colors ${
                          !slot.available
                            ? 'border-[#D5E8E6] bg-page text-[#8AA5A8] line-through'
                            : time === slot.time
                              ? 'border-[#0F766E] bg-[#0F766E] text-white cursor-pointer'
                              : 'border-[#B3CECB] text-[#0B3C49] hover:border-[#0F766E] cursor-pointer'
                        }`}
                      >
                        {formatTime(slot.time)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
