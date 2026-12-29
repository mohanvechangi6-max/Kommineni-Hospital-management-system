import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../components/Toast';
import {
  apiFetch,
  reportUrl,
  rescheduleAppointment,
  slipUrl,
  type AppointmentDto,
  type AppointmentPage,
  type AppointmentStatus,
} from '../../services/api';
import { formatKolkataDate, formatPaiseToInr, formatTime, hospitalDate } from '../../utils/format';
import { HAS_SLIP } from '../appointments/MyAppointments';
import { SlotPicker } from '../appointments/SlotPicker';
import { showsPayment, StatusBadge } from '../appointments/StatusBadge';
import { BUTTON, BUTTON_ALT, SaveError } from './ContentEditor';
import { VisitCare } from './VisitCare';
import { useSchedules } from './SchedulesPanel';

type Scope = 'admin' | 'doctor';

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending_payment: 'Waiting for payment',
  requested: 'Needs approval',
  confirmed: 'Confirmed',
  checked_in: 'Checked in',
  in_consultation: 'In consultation',
  completed: 'Completed',
  no_show: 'Did not come',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  expired: 'Payment expired',
};
const PAYMENT_LABELS: Record<string, string> = {
  not_required: 'No fee',
  due_at_hospital: 'To pay at the hospital',
  pending: 'Online payment pending',
  paid: 'Paid',
  refund_due: 'Refund due',
  refunded: 'Refunded',
};

/** Buttons offered for each status. The server applies the same rules again. */
const ACTIONS: Record<Scope, Partial<Record<AppointmentStatus, [AppointmentStatus, string][]>>> = {
  admin: {
    requested: [['confirmed', 'Approve'], ['rejected', 'Reject']],
    confirmed: [['checked_in', 'Check in'], ['no_show', 'Did not come'], ['cancelled', 'Cancel']],
    checked_in: [['completed', 'Completed'], ['no_show', 'Did not come']],
    no_show: [['checked_in', 'Check in']],
  },
  doctor: {
    confirmed: [['in_consultation', 'Start consultation'], ['no_show', 'Did not come']],
    checked_in: [['in_consultation', 'Start consultation'], ['no_show', 'Did not come']],
    in_consultation: [['completed', 'Finish consultation']],
  },
};

const INPUT = 'min-h-[40px] px-2.5 py-1.5 rounded-md border border-[#B3CECB] bg-white text-sm text-[#0B3C49]';
const EMPTY = { q: '', doctor: '', department: '', from: '', to: '', status: '' };

export function StaffAppointments({ scope, canRefund = false }: { scope: Scope; canRefund?: boolean }) {
  const [params] = useSearchParams();
  const linkedSearch = params.get('q') ?? '';
  const [filter, setFilter] = useState({ ...EMPTY, q: linkedSearch, from: linkedSearch ? '' : hospitalDate() });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(filter.q);
  const apply = (next: Partial<typeof EMPTY>) => {
    setFilter((prev) => ({ ...prev, ...next }));
    setPage(1);
  };

  // Opened from a notification while already on this page.
  useEffect(() => {
    if (!linkedSearch) return;
    setSearch(linkedSearch);
    setFilter({ ...EMPTY, q: linkedSearch });
    setPage(1);
  }, [linkedSearch]);
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilter((prev) => (prev.q === search ? prev : { ...prev, q: search }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = new URLSearchParams(Object.entries({ ...filter, page: String(page) }).filter(([, v]) => v)).toString();
  const list = useQuery({
    queryKey: [scope, 'appointments', query],
    queryFn: () => apiFetch<AppointmentPage>(`/api/v1/${scope}/appointments?${query}`),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
  const doctors = useSchedules(scope === 'admin').data ?? [];
  const departments = [
    ...new Map(doctors.flatMap(({ doctor: { department: d } }) => (d ? [[d._id, d.name.en] as const] : []))),
  ];
  const today = hospitalDate();
  const views: [string, Partial<typeof EMPTY>][] = [
    ['Today', { from: today, to: today }],
    ['Upcoming', { from: today }],
    ...(scope === 'admin' ? [['Needs approval', { status: 'requested' }] as [string, Partial<typeof EMPTY>]] : []),
    ['All', {}],
  ];

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">Appointments</h2>
      <div className="flex flex-wrap gap-2">
        {views.map(([label, preset]) => {
          const target = { ...EMPTY, ...preset };
          const active = JSON.stringify({ ...filter }) === JSON.stringify(target);
          return (
            <button
              key={label}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setSearch('');
                apply(target);
              }}
              className={`min-h-[38px] px-3.5 rounded-full border text-sm font-medium cursor-pointer ${
                active ? 'bg-[#0F766E] border-[#0F766E] text-white' : 'border-[#B3CECB] text-[#0B3C49] hover:border-[#0F766E]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <input type="search" aria-label="Search" placeholder="Patient, phone or reference" value={search} onChange={(e) => setSearch(e.target.value)} className={`${INPUT} grow min-w-[200px]`} />
        {scope === 'admin' && (
          <>
            <select aria-label="Department" value={filter.department} onChange={(e) => apply({ department: e.target.value })} className={INPUT}>
              <option value="">All departments</option>
              {departments.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
            <select aria-label="Doctor" value={filter.doctor} onChange={(e) => apply({ doctor: e.target.value })} className={INPUT}>
              <option value="">All doctors</option>
              {doctors.map(({ doctor }) => <option key={doctor._id} value={doctor._id}>{doctor.name.en}</option>)}
            </select>
          </>
        )}
        <select aria-label="Status" value={filter.status} onChange={(e) => apply({ status: e.target.value })} className={INPUT}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <label className="text-xs text-[#45606A]">
          From{' '}
          <input type="date" value={filter.from} onChange={(e) => apply({ from: e.target.value })} className={INPUT} />
        </label>
        <label className="text-xs text-[#45606A]">
          To{' '}
          <input type="date" value={filter.to} onChange={(e) => apply({ to: e.target.value })} className={INPUT} />
        </label>
      </div>

      <SaveError error={list.error} />
      {list.isLoading && <div aria-busy="true" className="h-32 rounded-lg bg-page animate-pulse" />}
      {list.data && (
        <p role="status" className="text-sm text-[#45606A]">
          {list.data.total === 0
            ? 'No appointments match.'
            : `${list.data.total} appointment${list.data.total === 1 ? '' : 's'}`}
        </p>
      )}
      <ul className="space-y-3">
        {list.data?.items.map((a) => <Row key={a._id} appointment={a} scope={scope} canRefund={canRefund} />)}
      </ul>
      {list.data && list.data.totalPages > 1 && (
        <div className="flex items-center gap-3 text-sm text-[#45606A]">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={`${BUTTON_ALT} disabled:opacity-50`}>Previous</button>
          Page {page} of {list.data.totalPages}
          <button type="button" disabled={page >= list.data.totalPages} onClick={() => setPage(page + 1)} className={`${BUTTON_ALT} disabled:opacity-50`}>Next</button>
        </div>
      )}
    </div>
  );
}

function Row({ appointment: a, scope, canRefund }: { appointment: AppointmentDto; scope: Scope; canRefund: boolean }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  // Rejecting or cancelling first asks for a note to the patient.
  const [asking, setAsking] = useState<AppointmentStatus | null>(null);
  const [note, setNote] = useState('');
  const [moving, setMoving] = useState(false);
  const [caring, setCaring] = useState(false);
  const [slot, setSlot] = useState({ date: '', time: '' });
  const onSlot = useCallback((date: string, time: string) => setSlot({ date, time }), []);
  const update = useMutation({
    mutationFn: (run: () => Promise<AppointmentDto>) => run(),
    onSuccess: (saved) => {
      setAsking(null);
      setMoving(false);
      toast(`${saved.referenceId}: ${STATUS_LABELS[saved.status]}${showsPayment(saved) ? `, ${PAYMENT_LABELS[saved.payment.status].toLowerCase()}` : ''}`);
    },
    onSettled: () => {
      for (const key of [[scope, 'appointments'], ['slots'], ['calendar']]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
  const patch = (path: string, body: object) =>
    update.mutate(() => apiFetch(`/api/v1/${scope}/appointments/${a._id}/${path}`, { method: 'PATCH', body: JSON.stringify(body) }));
  const { patient } = a;

  return (
    <li className="rounded-lg border border-[#D5E8E6] p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold text-[#0B3C49]">
          {formatTime(a.time)}, {formatKolkataDate(a.date)} · {patient.fullName}
        </p>
        <StatusBadge status={a.status} label={STATUS_LABELS[a.status]} />
      </div>
      <div className="text-sm text-[#45606A] space-y-0.5 break-words">
        <p>
          {patient.age} years, {patient.gender}, {patient.type} patient ·{' '}
          <a href={`tel:${patient.phone}`} className="text-[#0F766E] hover:underline">{patient.phone}</a>
          {patient.email && ` · ${patient.email}`}
        </p>
        <p>
          {scope === 'admin' && `${a.doctor?.name.en ?? 'Doctor removed'} · `}
          {{ in_person: 'In person', phone: 'Phone consultation', video: 'Video consultation' }[a.consultationType]} · {a.referenceId}{a.tokenNumber ? ` · Token ${a.tokenNumber}` : ''}
        </p>
        <p className="text-[#0B3C49]">Reason: {a.reason}</p>
        {showsPayment(a) && (
          <p>
            {formatPaiseToInr(a.payment.amountPaise) ?? 'Fee not set'} · {PAYMENT_LABELS[a.payment.status]}
          </p>
        )}
        {a.statusNote && <p>Note to patient: {a.statusNote}</p>}
        {scope === 'admin' && a.hasReport && <p>A medical report is attached. Only the doctor can open it.</p>}
      </div>
      <SaveError error={update.error} />

      {asking ? (
        <div className="flex flex-wrap gap-2">
          <input type="text" autoFocus aria-label="Note to the patient" placeholder="Reason (the patient will see this)" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className={`${INPUT} grow min-w-[220px]`} />
          <button type="button" disabled={update.isPending} onClick={() => patch('status', { status: asking, note })} className={BUTTON}>
            {asking === 'rejected' ? 'Reject appointment' : 'Cancel appointment'}
          </button>
          <button type="button" onClick={() => setAsking(null)} className={BUTTON_ALT}>Go back</button>
        </div>
      ) : moving && a.doctor ? (
        <div className="space-y-4">
          <SlotPicker doctorId={a.doctor._id} date={slot.date} time={slot.time} onChange={onSlot} />
          <div className="flex gap-2">
            <button type="button" disabled={!slot.time || update.isPending} onClick={() => update.mutate(() => rescheduleAppointment(a._id, slot.date, slot.time))} className={BUTTON}>
              Move appointment
            </button>
            <button type="button" onClick={() => setMoving(false)} className={BUTTON_ALT}>Go back</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {ACTIONS[scope][a.status]?.map(([next, label], i) => (
            <button
              key={next}
              type="button"
              disabled={update.isPending}
              onClick={() => (next === 'rejected' || next === 'cancelled' ? setAsking(next) : patch('status', { status: next }))}
              className={i === 0 ? BUTTON : BUTTON_ALT}
            >
              {label}
            </button>
          ))}
          {scope === 'admin' && a.payment.status === 'due_at_hospital' && !['cancelled', 'rejected'].includes(a.status) && (
            <button type="button" disabled={update.isPending} onClick={() => patch('payment', { status: 'paid' })} className={BUTTON_ALT}>Mark as paid</button>
          )}
          {scope === 'admin' && canRefund && a.payment.status === 'refund_due' && (
            <button type="button" disabled={update.isPending} onClick={() => patch('payment', { status: 'refunded' })} className={BUTTON_ALT}>Mark as refunded</button>
          )}
          {scope === 'admin' && a.canReschedule && (
            <button type="button" onClick={() => setMoving(true)} className={BUTTON_ALT}>Reschedule</button>
          )}
          {scope === 'doctor' && ['confirmed', 'checked_in', 'in_consultation', 'completed'].includes(a.status) && (
            <button type="button" aria-expanded={caring} onClick={() => setCaring(!caring)} className={BUTTON_ALT}>Plan and documents</button>
          )}
          {scope === 'doctor' && a.hasReport && (
            <a href={reportUrl(a._id)} download className={BUTTON_ALT}>Open medical report</a>
          )}
          {HAS_SLIP.includes(a.status) && <a href={slipUrl(a._id)} download className={BUTTON_ALT}>Slip</a>}
        </div>
      )}
      {caring && <VisitCare appointment={a} />}
    </li>
  );
}
