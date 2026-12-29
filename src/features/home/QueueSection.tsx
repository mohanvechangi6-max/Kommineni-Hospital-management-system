import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { fetchMyAppointments, fetchQueue, type QueueStatus } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useWatchQueue } from '../../hooks/useRealtime';
import { departmentTone } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { BTN_OUTLINE, Notice, Section } from '../../components/ui';

const TONE: Record<QueueStatus, string> = {
  in_consultation: 'bg-emerald-100 text-emerald-800',
  waiting: 'bg-amber-100 text-amber-800',
  open: 'bg-sky-100 text-sky-800',
  closed: 'bg-[#D5E8E6] text-[#45606A]',
  on_leave: 'bg-red-100 text-red-800',
};

export function QueueSection({ page = false }: { page?: boolean }) {
  const { t } = useTranslation();
  // Socket.IO announces changes; the slow refetch covers a dropped connection.
  const queue = useQuery({ queryKey: ['queue'], queryFn: fetchQueue, refetchInterval: 60_000 });
  useWatchQueue();
  const { user } = useAuth();
  const mine = useQuery({ queryKey: ['my-appointments'], queryFn: fetchMyAppointments, enabled: Boolean(user) });
  const today = user ? (mine.data ?? []).filter((a) => a.date === queue.data?.date && a.tokenNumber && ['checked_in', 'in_consultation'].includes(a.status)) : [];

  return (
    <Section page={page} id="queue" tone="teal" label={t('queue.sectionLabel')} title={t('queue.heading')} subtitle={t('queue.subtitle')}>
      {today.map((a) => {
        const ahead = a.patientsAhead ?? 0;
        return (
          <div key={a._id} role="status" className="mb-6 rounded-3xl bg-teal-700 text-white p-6 sm:p-8 flex flex-wrap items-center gap-x-12 gap-y-4">
            <div>
              <p className="text-sm">{t('queue.yourToken')}</p>
              <p className="text-5xl font-semibold tabular-nums">{a.tokenNumber}</p>
            </div>
            <div>
              <p className="text-sm">{t('queue.currentToken')}</p>
              <p className="text-3xl font-semibold tabular-nums">{queue.data?.queues.find((q) => q.doctorId === a.doctor?._id)?.currentToken ?? t('queue.none')}</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-lg font-semibold">
                {a.status === 'in_consultation' ? t('queue.yourTurn') : ahead ? t('queue.ahead', { count: ahead }) : t('queue.next')}
              </p>
              {a.status === 'checked_in' && ahead > 0 && a.slotMinutes && <p>{t('queue.estimate')}: {t('queue.minutes', { count: ahead * a.slotMinutes })}</p>}
              <p className="text-sm">{[a.patient.fullName, a.doctor?.name.en].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
        );
      })}
      {queue.isError ? (
        <div role="alert" className="space-y-4">
          <p className="text-[#B42318]">{t('queue.error')}</p>
          <button type="button" onClick={() => void queue.refetch()} className={BTN_OUTLINE}>{t('states.retry')}</button>
        </div>
      ) : !queue.data ? (
        <div aria-busy="true" className="h-40 rounded-2xl bg-[#D5E8E6]/70 animate-pulse" />
      ) : queue.data.queues.length === 0 ? (
        <Notice title={t('queue.emptyTitle')} body={t('queue.emptyBody')} />
      ) : (
        <Reveal className="space-y-4">
          <p className="flex items-center gap-2 text-sm text-[#45606A]">
            <span aria-hidden="true" className="relative flex w-2.5 h-2.5">
              <span className="absolute inset-0 rounded-full bg-[#18A999] motion-safe:animate-ping" />
              <span className="relative w-2.5 h-2.5 rounded-full bg-[#18A999]" />
            </span>
            <strong className="font-semibold text-[#0B3C49]">{t('queue.live')}</strong>
            {t('queue.updated', {
              time: new Date(queue.data.updatedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }),
            })}
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {queue.data.queues.map((q) => (
              <li key={q.doctorId} className={`rounded-2xl border-2 bg-white p-6 space-y-5 ${departmentTone(q.departmentSlug).border}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-[#0B3C49]">{q.doctorName.en}</h3>
                    {q.departmentName && <p className={`text-sm font-medium ${departmentTone(q.departmentSlug).text}`}>{q.departmentName.en}</p>}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[q.status]}`}>{t(`queue.status.${q.status}`)}</span>
                </div>
                <dl className="grid grid-cols-3 gap-3 text-[#0B3C49]">
                  {[
                    [t('queue.currentToken'), q.currentToken ?? t('queue.none')],
                    [t('queue.waiting'), q.waiting],
                    [
                      t('queue.estimate'),
                      q.estimatedWaitMinutes === null ? t('queue.none') : q.estimatedWaitMinutes ? t('queue.minutes', { count: q.estimatedWaitMinutes }) : t('queue.noWait'),
                    ],
                  ].map(([label, value], i) => (
                    <div key={label} className="flex flex-col justify-between gap-1">
                      <dt className="text-xs text-[#45606A]">{label}</dt>
                      <dd className={`font-semibold tabular-nums ${i < 2 && typeof value === 'number' ? 'text-3xl' : 'text-sm'}`}>{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <p className="text-sm text-[#45606A]">
            {t('queue.note')}{' '}
            {!user && <Link to="/sign-in" state={{ from: '/queue' }} className="font-semibold text-[#0F766E] hover:underline">{t('queue.signIn')}</Link>}
          </p>
        </Reveal>
      )}
    </Section>
  );
}
