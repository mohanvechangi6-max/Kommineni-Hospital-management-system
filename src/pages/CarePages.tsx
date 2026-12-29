import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Download, Trash2 } from 'lucide-react';
import { useToast } from '../components/Toast';
import { BTN_OUTLINE, BTN_PRIMARY, FilterChips } from '../components/ui';
import { StatusBadge } from '../features/appointments/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useHomepage } from '../hooks/useHomepage';
import {
  ApiClientError,
  apiFetch,
  BLOOD_GROUPS,
  DOCUMENT_KINDS,
  documentUrl,
  fetchMyAppointments,
  reportUrl,
  slipUrl,
  type DonorDto,
  type PatientDocumentDto,
  type ReminderDto,
  type ServiceRequestDto,
} from '../services/api';
import { formatKolkataDate, formatTime, hospitalDate, pickLocalized } from '../utils/format';

const INPUT = 'w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#B3CECB] bg-white text-base text-[#0B3C49]';
const CARD = 'rounded-2xl border border-[#D5E8E6] bg-white p-5 sm:p-7 space-y-5';
const H2 = 'text-xl font-semibold text-[#0B3C49]';

function Shell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="bg-page py-10 sm:py-14 min-h-[70vh]">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-[#0B3C49]">{title}</h1>
          <p className="text-[#45606A]">{subtitle}</p>
        </div>
        {children}
      </div>
    </section>
  );
}

/** The server checks the session again on every request; this only sends visitors to sign in first. */
function SignedIn({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  if (isLoading) return <div className="min-h-[60vh] bg-page" aria-busy="true" />;
  return user ? <>{children}</> : <Navigate to="/sign-in" state={{ from: pathname }} replace />;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm font-medium text-[#0B3C49]">
      <span className="block">{label}</span>
      {children}
      {hint && <span className="block text-xs font-normal text-[#45606A]">{hint}</span>}
    </label>
  );
}

function Consent({ label }: { label: string }) {
  return (
    <label className="flex items-start gap-3 text-sm text-[#0B3C49]">
      <input type="checkbox" required className="mt-0.5 w-5 h-5 shrink-0 accent-[#0F766E]" />
      {label}
    </label>
  );
}

function useErrorText() {
  const { t } = useTranslation();
  return (err: unknown) => {
    if (!err) return null;
    if (!(err instanceof ApiClientError)) return t('states.errorBody');
    return Object.values(err.fields ?? {})[0] ?? err.message;
  };
}

function Problem({ error }: { error: unknown }) {
  const text = useErrorText()(error);
  return text ? <p role="alert" className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm text-[#B42318]">{text}</p> : null;
}

const post = <T,>(url: string, body: unknown, method = 'POST') => apiFetch<T>(`/api/v1/me/${url}`, { method, body: JSON.stringify(body) });

export function HealthLockerPage({ initialKind = '' }: { initialKind?: string }) {
  return <SignedIn><Locker key={initialKind} initialKind={initialKind} /></SignedIn>;
}

function Locker({ initialKind }: { initialKind: string }) {
  const { t } = useTranslation();
  const [kind, setKind] = useState(initialKind);
  const documents = useQuery({ queryKey: ['my-documents'], queryFn: () => apiFetch<PatientDocumentDto[]>('/api/v1/me/documents') });
  const visits = useQuery({ queryKey: ['my-appointments'], queryFn: fetchMyAppointments });
  const shown = documents.data?.filter((d) => !kind || d.kind === kind) ?? [];
  const own = visits.data?.filter((a) => a.hasReport) ?? [];
  const past = visits.data?.filter((a) => a.status === 'completed') ?? [];
  const row = 'py-3.5 flex flex-wrap items-center justify-between gap-3';
  return (
    <Shell title={t('locker.title')} subtitle={t('locker.subtitle')}>
      <Problem error={documents.error ?? visits.error} />
      <div className={CARD}>
        <h2 className={H2}>{t('locker.fromHospital')}</h2>
        <FilterChips label={t('departments.filterLabel')} value={kind} onChange={setKind} options={[['', t('gallery.filterAll')], ...DOCUMENT_KINDS.map((k): [string, string] => [k, t(`locker.kinds.${k}`)])]} />
        {documents.isLoading && <div aria-busy="true" className="h-16 rounded-xl bg-page animate-pulse" />}
        {documents.data && shown.length === 0 && <p className="text-[#45606A]">{t('locker.empty')}</p>}
        <ul className="divide-y divide-[#D5E8E6]">
          {shown.map((d) => (
            <li key={d._id} className={row}>
              <div className="min-w-0">
                <p className="font-semibold text-[#0B3C49] break-words">{d.title}</p>
                <p className="text-sm text-[#45606A]">
                  {[t(`locker.kindOne.${d.kind}`), d.patientName, pickLocalized(d.doctorName), d.visitDate && formatKolkataDate(d.visitDate)].filter(Boolean).join(' · ')}
                </p>
              </div>
              <a href={documentUrl(d._id)} download aria-label={`${t('locker.download')}: ${d.title}`} className={BTN_OUTLINE}><Download className="w-4 h-4" aria-hidden="true" />{t('locker.download')}</a>
            </li>
          ))}
        </ul>
      </div>
      <div className={CARD}>
        <h2 className={H2}>{t('labReports.attached')}</h2>
        {visits.data && own.length === 0 && <p className="text-[#45606A]">{t('labReports.empty')}</p>}
        <ul className="divide-y divide-[#D5E8E6]">
          {own.map((a) => (
            <li key={a._id} className={row}>
              <span className="text-[#0B3C49]">{pickLocalized(a.doctor?.name)} · {formatKolkataDate(a.date)}</span>
              <a href={reportUrl(a._id)} download className={BTN_OUTLINE}><Download className="w-4 h-4" aria-hidden="true" />{t('locker.download')}</a>
            </li>
          ))}
        </ul>
      </div>
      <div className={CARD}>
        <h2 className={H2}>{t('locker.pastVisits')}</h2>
        {visits.data && past.length === 0 && <p className="text-[#45606A]">{t('locker.noVisits')}</p>}
        <ul className="divide-y divide-[#D5E8E6]">
          {past.map((a) => (
            <li key={a._id} className={row}>
              <span className="text-[#0B3C49]">{[a.patient.fullName, pickLocalized(a.doctor?.name), formatKolkataDate(a.date)].filter(Boolean).join(' · ')}</span>
              <a href={slipUrl(a._id)} download className="py-1 text-sm font-semibold text-[#0F766E] hover:underline">{t('booking.downloadSlip')}</a>
            </li>
          ))}
        </ul>
        <Link to="/account" className={BTN_OUTLINE}>{t('booking.myAppointments')}</Link>
      </div>
    </Shell>
  );
}

export const RemindersPage = () => <SignedIn><Reminders /></SignedIn>;

function Reminders() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [times, setTimes] = useState(['08:00']);
  const list = useQuery({ queryKey: ['my-reminders'], queryFn: () => apiFetch<ReminderDto[]>('/api/v1/me/reminders') });
  const keep = (data: ReminderDto[]) => queryClient.setQueryData(['my-reminders'], data);
  const add = useMutation({ mutationFn: (body: object) => post<ReminderDto[]>('reminders', body) });
  const remove = useMutation({ mutationFn: (id: string) => apiFetch<ReminderDto[]>(`/api/v1/me/reminders/${id}`, { method: 'DELETE' }), onSuccess: keep });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    add.mutate({ ...Object.fromEntries(new FormData(form)), times }, {
      onSuccess: (data) => {
        keep(data);
        toast(t('reminders.saved'));
        form.reset();
        setTimes(['08:00']);
      },
    });
  };
  return (
    <Shell title={t('reminders.title')} subtitle={t('reminders.subtitle')}>
      <p className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-[15px] text-[#0B3C49]">{t('reminders.notice')}</p>
      <form onSubmit={submit} className={CARD}>
        <h2 className={H2}>{t('reminders.add')}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label={t('reminders.medicine')}><input name="medicine" required minLength={2} maxLength={120} className={INPUT} /></Field>
          <Field label={t('reminders.note')}><input name="note" maxLength={200} placeholder={t('reminders.notePlaceholder')} className={INPUT} /></Field>
          <Field label={t('reminders.start')}><input name="startDate" type="date" required defaultValue={hospitalDate()} className={INPUT} /></Field>
          <Field label={t('reminders.end')}><input name="endDate" type="date" required min={hospitalDate()} defaultValue={hospitalDate(6)} className={INPUT} /></Field>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-[#0B3C49]">{t('reminders.times')}</legend>
          <div className="flex flex-wrap items-center gap-3">
            {times.map((time, i) => (
              <span key={i} className="flex items-center gap-1">
                <input type="time" required aria-label={t('reminders.timeNumber', { number: i + 1 })} value={time} onChange={(e) => setTimes(times.map((x, j) => (i === j ? e.target.value : x)))} className={`${INPUT} !w-auto`} />
                {times.length > 1 && <button type="button" aria-label={t('reminders.removeTime', { number: i + 1 })} onClick={() => setTimes(times.filter((_, j) => j !== i))} className="w-10 h-10 flex items-center justify-center text-[#B42318] cursor-pointer"><Trash2 className="w-4 h-4" /></button>}
              </span>
            ))}
            {times.length < 6 && <button type="button" onClick={() => setTimes([...times, '20:00'])} className={BTN_OUTLINE}>{t('reminders.addTime')}</button>}
          </div>
        </fieldset>
        <Problem error={add.error} />
        <button type="submit" disabled={add.isPending} className={BTN_PRIMARY}>{t('reminders.save')}</button>
      </form>
      <div className={CARD}>
        <h2 className={H2}>{t('reminders.active')}</h2>
        <Problem error={list.error ?? remove.error} />
        {list.data?.length === 0 && <p className="text-[#45606A]">{t('reminders.empty')}</p>}
        <ul className="divide-y divide-[#D5E8E6]">
          {list.data?.map((r) => (
            <li key={r._id} className="py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-[#0B3C49] break-words">{r.medicine}{r.note && `, ${r.note}`}</p>
                <p className="text-sm text-[#45606A]">{r.times.map(formatTime).join(', ')} · {t('reminders.until', { date: formatKolkataDate(r.endDate) })}</p>
              </div>
              <button type="button" disabled={remove.isPending} onClick={() => remove.mutate(r._id)} aria-label={`${t('reminders.remove')}: ${r.medicine}`} className="shrink-0 py-2 text-sm font-semibold text-[#B42318] hover:underline cursor-pointer">{t('reminders.remove')}</button>
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  );
}

function MyRequests({ type }: { type: ServiceRequestDto['type'] }) {
  const { t } = useTranslation();
  const list = useQuery({ queryKey: ['my-requests'], queryFn: () => apiFetch<ServiceRequestDto[]>('/api/v1/me/requests'), refetchInterval: 60_000 });
  const mine = list.data?.filter((r) => r.type === type) ?? [];
  if (mine.length === 0) return <Problem error={list.error} />;
  return (
    <div className={CARD}>
      <h2 className={H2}>{t('requests.mine')}</h2>
      <ul className="divide-y divide-[#D5E8E6]">
        {mine.map((r) => (
          <li key={r._id} className="py-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-[#0B3C49]">{r.bloodGroup ? `${r.bloodGroup} · ${t('requests.units', { count: r.units ?? 1 })}` : pickLocalized(r.department?.name)}</p>
              <p className="text-sm text-[#45606A] break-words">{r.details}</p>
              <p className="text-xs text-[#45606A]">{r.referenceId} · {formatKolkataDate(r.createdAt)}</p>
            </div>
            <StatusBadge status={r.status === 'closed' ? 'completed' : r.status === 'in_review' ? 'checked_in' : 'requested'} label={t(`requests.status.${r.status}`)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Sends one request form and shows the saved reference. */
function useRequest(url: string) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const send = useMutation({ mutationFn: (body: object) => post<{ referenceId: string }>(url, body) });
  const submit = (extra: (values: Record<string, string>) => object) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    send.mutate({ ...values, ...extra(values), consentAcknowledged: true }, {
      onSuccess: ({ referenceId }) => {
        form.reset();
        toast(t('requests.sent', { referenceId }));
        void queryClient.invalidateQueries({ queryKey: ['my-requests'] });
      },
    });
  };
  return { send, submit };
}

export const SecondOpinionPage = () => <SignedIn><SecondOpinion /></SignedIn>;

function SecondOpinion() {
  const { t } = useTranslation();
  const { data } = useHomepage();
  const { send, submit } = useRequest('requests/second-opinion');
  return (
    <Shell title={t('opinion.title')} subtitle={t('opinion.subtitle')}>
      <form onSubmit={submit(() => ({}))} className={CARD}>
        <Field label={t('booking.steps.department')}>
          <select name="department" required defaultValue="" className={INPUT}>
            <option value="" disabled>{t('booking.departmentTitle')}</option>
            {data?.departments.map((d) => <option key={d._id} value={d._id}>{d.name.en}</option>)}
          </select>
        </Field>
        <Field label={t('opinion.details')} hint={t('opinion.detailsHint')}><textarea name="details" required minLength={10} maxLength={1500} rows={6} className={INPUT} /></Field>
        <Consent label={t('requests.consent')} />
        <Problem error={send.error} />
        <button type="submit" disabled={send.isPending} className={BTN_PRIMARY}>{t('requests.send')}</button>
      </form>
      <MyRequests type="second_opinion" />
    </Shell>
  );
}

export function BloodDonationPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <Shell title={t('blood.title')} subtitle={t('blood.subtitle')}>
      <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-[15px] text-[#0B3C49]">{t('blood.urgent')}</p>
      {user ? (
        <>
          <Donor />
          <BloodRequest />
          <MyRequests type="blood" />
        </>
      ) : (
        <div className={CARD}>
          <p className="text-[#0B3C49]">{t('blood.signIn')}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/sign-in" state={{ from: '/blood-donation' }} className={BTN_PRIMARY}>{t('nav.signIn')}</Link>
            <Link to="/register" className={BTN_OUTLINE}>{t('nav.register')}</Link>
          </div>
        </div>
      )}
    </Shell>
  );
}

function GroupSelect({ value = '' }: { value?: string }) {
  const { t } = useTranslation();
  return (
    <Field label={t('blood.group')}>
      <select name="bloodGroup" required defaultValue={value} className={INPUT}>
        <option value="" disabled>{t('blood.chooseGroup')}</option>
        {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
      </select>
    </Field>
  );
}

function Donor() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const donor = useQuery({ queryKey: ['my-donor'], queryFn: () => apiFetch<DonorDto | null>('/api/v1/me/donor') });
  const done = (key: string) => ({
    onSuccess: (data: DonorDto | null) => {
      queryClient.setQueryData(['my-donor'], data);
      toast(t(key));
    },
  });
  const save = useMutation({ mutationFn: (body: object) => post<DonorDto | null>('donor', body, 'PUT'), ...done('blood.saved') });
  const remove = useMutation({ mutationFn: () => apiFetch<DonorDto | null>('/api/v1/me/donor', { method: 'DELETE' }), ...done('blood.removed') });
  if (donor.isLoading) return <div aria-busy="true" className="h-40 rounded-2xl bg-white animate-pulse" />;
  const d = donor.data;
  return (
    <form
      key={d ? 'donor' : 'new'}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ ...Object.fromEntries(new FormData(e.currentTarget)), consentAcknowledged: true });
      }}
      className={CARD}
    >
      <h2 className={H2}>{t(d ? 'blood.donorYou' : 'blood.donorTitle')}</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <GroupSelect value={d?.bloodGroup} />
        <Field label={t('blood.area')}><input name="area" required minLength={2} maxLength={120} defaultValue={d?.area} className={INPUT} /></Field>
        <Field label={t('blood.last')}><input name="lastDonationDate" type="date" max={hospitalDate()} defaultValue={d?.lastDonationDate ?? ''} className={INPUT} /></Field>
      </div>
      <Consent label={t('blood.donorConsent')} />
      <Problem error={donor.error ?? save.error ?? remove.error} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={save.isPending} className={BTN_PRIMARY}>{t(d ? 'blood.update' : 'blood.register')}</button>
        {d && <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className={BTN_OUTLINE}>{t('blood.leave')}</button>}
      </div>
    </form>
  );
}

function BloodRequest() {
  const { t } = useTranslation();
  const { send, submit } = useRequest('requests/blood');
  return (
    <form onSubmit={submit((v) => ({ units: Number(v.units) }))} className={CARD}>
      <h2 className={H2}>{t('blood.requestTitle')}</h2>
      <div className="grid sm:grid-cols-3 gap-4">
        <GroupSelect />
        <Field label={t('blood.units')}><input name="units" type="number" required min={1} max={20} defaultValue={1} className={INPUT} /></Field>
        <Field label={t('blood.neededBy')}><input name="neededBy" type="date" required min={hospitalDate()} defaultValue={hospitalDate()} className={INPUT} /></Field>
      </div>
      <Field label={t('blood.details')}><textarea name="details" required minLength={5} maxLength={1500} rows={3} className={INPUT} /></Field>
      <Consent label={t('requests.consent')} />
      <Problem error={send.error} />
      <button type="submit" disabled={send.isPending} className={BTN_PRIMARY}>{t('requests.send')}</button>
    </form>
  );
}
