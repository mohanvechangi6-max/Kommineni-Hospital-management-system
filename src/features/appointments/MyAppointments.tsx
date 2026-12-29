import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, Video } from 'lucide-react';
import { useToast } from '../../components/Toast';
import {
  cancelAppointment,
  fetchMyAppointments,
  rescheduleAppointment,
  slipUrl,
  type AppointmentDto,
} from '../../services/api';
import { formatKolkataDate, formatPaiseToInr, formatTime, hospitalDate, pickLocalized } from '../../utils/format';
import { FeedbackForm } from '../care/FeedbackForm';
import { IN_PROGRESS } from '../care/journey';
import { JourneySteps } from '../care/JourneySteps';
import { appointmentErrorKey } from './errors';
import { payOnline } from './payOnline';
import { SlotPicker } from './SlotPicker';
import { showsPayment, StatusBadge } from './StatusBadge';

export const HAS_SLIP = ['requested', 'confirmed', 'checked_in', 'in_consultation', 'completed', 'no_show'];
const LINK = 'min-h-[36px] text-sm font-semibold hover:underline cursor-pointer disabled:opacity-60';
const PRIMARY =
  'inline-flex items-center justify-center min-h-[42px] px-4 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] disabled:opacity-60 text-white text-sm font-medium cursor-pointer';

export function MyAppointments() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['my-appointments'],
    queryFn: fetchMyAppointments,
    refetchInterval: 60_000,
  });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[#0B3C49]">{t('booking.myAppointments')}</h2>
      {isLoading && <div aria-busy="true" className="h-28 rounded-lg bg-page animate-pulse" />}
      {isError && (
        <p role="alert" className="text-sm text-[#B42318]">
          {t('states.errorBody')}{' '}
          <button type="button" onClick={() => void refetch()} className="font-semibold underline cursor-pointer">
            {t('states.retry')}
          </button>
        </p>
      )}
      {data?.length === 0 && <p className="text-sm text-[#45606A]">{t('booking.none')}</p>}
      <ul className="space-y-3">{data?.map((a) => <AppointmentCard key={a._id} appointment={a} />)}</ul>
      <Link to="/book-appointment" className={PRIMARY}>
        {t('nav.bookAppointment')}
      </Link>
    </div>
  );
}

function AppointmentCard({ appointment: a }: { appointment: AppointmentDto }) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'view' | 'cancel' | 'move'>('view');
  const [slot, setSlot] = useState({ date: '', time: '' });
  const onSlot = useCallback((date: string, time: string) => setSlot({ date, time }), []);

  const options = (successKey: string) => ({
    onSuccess: (result: AppointmentDto | null) => {
      if (result) {
        toast(t(successKey));
        setMode('view');
      }
    },
    onError: (err: unknown) => toast(t(appointmentErrorKey(err)), 'error'),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['slots'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
  const cancel = useMutation({ mutationFn: () => cancelAppointment(a._id), ...options('booking.toasts.cancelled') });
  const move = useMutation({
    mutationFn: () => rescheduleAppointment(a._id, slot.date, slot.time),
    ...options('booking.toasts.rescheduled'),
  });
  const pay = useMutation({ mutationFn: () => payOnline(a), ...options('booking.toasts.paid') });
  const fee = formatPaiseToInr(a.payment.amountPaise);

  return (
    <li className="rounded-lg border border-[#D5E8E6] p-4 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold text-[#0B3C49]">
          {formatKolkataDate(a.date)}, {formatTime(a.time)}
        </p>
        <StatusBadge status={a.status} label={t(`booking.status.${a.status}`)} />
      </div>
      <p className="text-sm text-[#45606A]">
        {[pickLocalized(a.doctor?.name), pickLocalized(a.doctor?.department?.name)]
          .filter(Boolean)
          .join(' · ')}
        <br />
        {a.patient.fullName} · {a.referenceId} {a.tokenNumber && <strong>· {t('queue.yourToken')} {a.tokenNumber}</strong>}
        {showsPayment(a) && (
          <>
            <br />
            {fee && `${fee} · `}
            {t(`booking.paymentStatus.${a.payment.status}`)}
          </>
        )}
      </p>
      {a.statusNote && <p className="text-sm text-[#0B3C49]">{t('booking.hospitalNote', { note: a.statusNote })}</p>}

      {a.consultationType === 'video' && ['confirmed', 'checked_in', 'in_consultation'].includes(a.status) && (
        a.meetingUrl ? (
          <a href={a.meetingUrl} target="_blank" rel="noreferrer" className={`${PRIMARY} gap-2 !bg-sky-700`}>
            <Video className="w-4 h-4" aria-hidden="true" />
            {t('booking.joinVideo')}
          </a>
        ) : (
          <p className="text-sm text-[#0B3C49]">{t('booking.videoPending')}</p>
        )
      )}
      {(IN_PROGRESS.includes(a.status) || (a.status === 'completed' && (a.followUpDate || a.tests === 'ordered'))) && (
        <details className="rounded-md bg-page px-4 py-2.5">
          <summary className="cursor-pointer text-sm font-semibold text-[#0B3C49]">{t('journey.title')}</summary>
          <div className="pt-3"><JourneySteps appointment={a} /></div>
        </details>
      )}
      {a.followUpDate && a.followUpDate >= hospitalDate() && a.doctor && (
        <p className="text-sm text-[#0B3C49]">
          {t('booking.followUp', { date: formatKolkataDate(a.followUpDate) })}{' '}
          <Link to={`/book-appointment?doctor=${a.doctor._id}`} className="font-semibold text-[#0F766E] hover:underline">{t('nav.bookAppointment')}</Link>
        </p>
      )}
      {a.status === 'completed' && (a.hasFeedback ? <p className="text-sm text-[#45606A]">{t('feedback.done')}</p> : <FeedbackForm appointment={a} />)}

      {mode === 'view' && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {a.status === 'pending_payment' && (
            <button type="button" disabled={pay.isPending} onClick={() => pay.mutate()} className={PRIMARY}>
              {t('booking.payNow')}
            </button>
          )}
          {HAS_SLIP.includes(a.status) && (
            <a href={slipUrl(a._id)} download className={`${LINK} inline-flex items-center gap-1.5 text-[#0F766E]`}>
              <Download className="w-4 h-4" aria-hidden="true" />
              {t('booking.downloadSlip')}
            </a>
          )}
          {a.canReschedule && a.doctor && (
            <button type="button" onClick={() => setMode('move')} className={`${LINK} text-[#0F766E]`}>
              {t('booking.reschedule')}
            </button>
          )}
          {a.canCancel && (
            <button type="button" onClick={() => setMode('cancel')} className={`${LINK} text-[#B42318]`}>
              {t('booking.cancel')}
            </button>
          )}
        </div>
      )}
      {mode === 'cancel' && (
        <div className="flex flex-wrap items-center gap-x-5">
          <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate()} className={`${LINK} text-[#B42318]`}>
            {t('booking.confirmCancel')}
          </button>
          <button type="button" onClick={() => setMode('view')} className={`${LINK} text-[#45606A]`}>
            {t('booking.keep')}
          </button>
        </div>
      )}
      {mode === 'move' && (
        <div className="pt-3 space-y-4">
          <SlotPicker doctorId={a.doctor!._id} date={slot.date} time={slot.time} onChange={onSlot} />
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" disabled={!slot.time || move.isPending} onClick={() => move.mutate()} className={PRIMARY}>
              {t('booking.confirmReschedule')}
            </button>
            <button type="button" onClick={() => setMode('view')} className={`${LINK} text-[#45606A]`}>
              {t('booking.keepTime')}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
