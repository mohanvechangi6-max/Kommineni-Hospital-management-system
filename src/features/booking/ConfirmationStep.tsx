import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Clock, Download } from 'lucide-react';
import { useToast } from '../../components/Toast';
import { slipUrl, uploadReport, type AppointmentDto, type CheckoutDto } from '../../services/api';
import { formatKolkataDate, formatPaiseToInr, formatTime, pickLocalized } from '../../utils/format';
import { appointmentErrorKey } from '../appointments/errors';
import { payOnline } from '../appointments/payOnline';
import { PRIMARY, SECONDARY } from './ui';

export function ConfirmationStep({
  booked,
  checkout,
  report,
  onSettled,
  onRestart,
}: {
  booked: AppointmentDto;
  checkout: CheckoutDto | null;
  report: File | null;
  onSettled: () => void;
  onRestart: () => void;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [a, setAppointment] = useState(booked);

  const pay = useMutation({
    mutationFn: () => payOnline(a, checkout),
    onSuccess: (paid) => {
      if (!paid) return;
      setAppointment(paid);
      onSettled();
    },
    onError: (err) => toast(t(appointmentErrorKey(err)), 'error'),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['my-appointments'] }),
  });
  const upload = useMutation({
    mutationFn: (file: File) => uploadReport(booked._id, file),
    onSuccess: () => toast(t('booking.toasts.reportSaved')),
    onError: () => toast(t('booking.errors.reportFailed'), 'error'),
  });

  // Runs once per booking, also under React's development double mount.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (report) upload.mutate(report);
    if (booked.status === 'pending_payment') pay.mutate();
  }, []);

  const pending = a.status === 'pending_payment';
  // Paid too late and the time had already gone to someone else.
  const refund = a.payment.status === 'refund_due';
  const title = refund ? 'refundTitle' : pending ? 'pendingTitle' : a.status === 'requested' ? 'requestedTitle' : 'successTitle';
  const body = refund ? 'refundBody' : pending ? 'pendingBody' : a.status === 'requested' ? 'requestedBody' : 'successBody';
  const Icon = pending || refund || a.status === 'requested' ? Clock : CircleCheck;
  const until = a.holdExpiresAt
    ? new Intl.DateTimeFormat('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      }).format(new Date(a.holdExpiresAt))
    : '';
  const fee = formatPaiseToInr(a.payment.amountPaise);
  const rows = [
    [t('booking.doctor'), [pickLocalized(a.doctor?.name), pickLocalized(a.doctor?.department?.name)].filter(Boolean).join(', ')],
    [t('booking.when'), `${formatKolkataDate(a.date)}, ${formatTime(a.time)}`],
    [t('booking.patientName'), a.patient.fullName],
    [t('booking.consultationType'), t(`booking.types.${a.consultationType}`)],
    [t('doctors.feeLabel'), fee ?? t('booking.feeAtDesk')],
    [t('booking.paymentStatusLabel'), t(`booking.paymentStatus.${a.payment.status}`)],
  ];

  return (
    <div role="status" className="space-y-6">
      <div className="text-center space-y-3">
        <span className={`w-16 h-16 mx-auto rounded-full inline-flex items-center justify-center ${Icon === Clock ? 'bg-[#FEF3C7] text-[#92400E]' : 'bg-[#D6F0EC] text-[#0F766E]'}`}>
          <Icon className="w-8 h-8" aria-hidden="true" />
        </span>
        <h2 className="text-2xl font-semibold text-[#0B3C49]">{t(`booking.${title}`)}</h2>
        <p className="max-w-[56ch] mx-auto text-[15px] text-[#45606A]">{t(`booking.${body}`, { time: until })}</p>
      </div>
      <div className="rounded-lg border border-[#0F766E]/30 bg-page p-5 text-center">
        <p className="text-sm text-[#45606A]">{t('booking.reference')}</p>
        <p className="text-2xl font-semibold text-[#0B3C49] tabular-nums">{a.referenceId}</p>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 rounded-lg bg-page p-5">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-[#45606A]">{label}</dt>
            <dd className="font-semibold text-[#0B3C49] break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {upload.isError && report && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md border border-[#B42318]/35 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B42318]">
          {t('booking.errors.reportFailed')}
          <button type="button" onClick={() => upload.mutate(report)} className="font-semibold underline cursor-pointer">
            {t('states.retry')}
          </button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-3">
        {pending ? (
          <button type="button" disabled={pay.isPending} onClick={() => pay.mutate()} className={PRIMARY}>
            {pay.isPending ? t('booking.waitingPayment') : t('booking.payNow')}
          </button>
        ) : (
          !refund && (
            <a href={slipUrl(a._id)} download className={PRIMARY}>
              <Download className="w-4 h-4" aria-hidden="true" />
              {t('booking.downloadSlip')}
            </a>
          )
        )}
        <Link to="/account" className={SECONDARY}>
          {t('booking.myAppointments')}
        </Link>
        <button type="button" onClick={onRestart} className={SECONDARY}>
          {t('booking.bookAnother')}
        </button>
      </div>
    </div>
  );
}
