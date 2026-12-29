import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '../components/Toast';
import { appointmentErrorKey } from '../features/appointments/errors';
import { SlotPicker } from '../features/appointments/SlotPicker';
import { AuthAlert } from '../features/auth/AuthCard';
import { ConfirmationStep } from '../features/booking/ConfirmationStep';
import { ConsultationStep, type ConsultationForm } from '../features/booking/ConsultationStep';
import { DepartmentStep, DoctorStep } from '../features/booking/DoctorSteps';
import { PatientStep, type PatientForm } from '../features/booking/PatientStep';
import { StepIndicator } from '../features/booking/StepIndicator';
import { ChoiceGroup, PRIMARY, SECONDARY, StepActions, StepHeading } from '../features/booking/ui';
import { useAuth } from '../hooks/useAuth';
import {
  ApiClientError,
  bookAppointment,
  fetchHomepageData,
  type HomepageAggregateDto,
  type PatientDetails,
  type PaymentMethod,
} from '../services/api';
import { formatKolkataDate, formatPaiseToInr, formatTime, pickLocalized } from '../utils/format';

const EMPTY_CONSULTATION: ConsultationForm = { consultationType: 'in_person', reason: '', report: null };

export function BookingPage() {
  const { t } = useTranslation();
  const { isLoading: authLoading } = useAuth();
  const { data, isError, refetch } = useQuery({ queryKey: ['public-homepage'], queryFn: fetchHomepageData });
  // "Book another" starts the steps from the beginning.
  const [round, setRound] = useState(0);

  return (
    <section className="bg-page py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-[2rem] font-semibold leading-tight text-[#0B3C49]">{t('booking.title')}</h1>
          <p className="text-[15px] text-[#45606A]">{t('booking.subtitle')}</p>
        </div>
        {isError && !data ? (
          <div role="alert" className="rounded-lg border border-[#D5E8E6] bg-white p-6 space-y-4">
            <p className="text-[#B42318]">{t('states.errorBody')}</p>
            <button type="button" onClick={() => void refetch()} className={SECONDARY}>{t('states.retry')}</button>
          </div>
        ) : !data || authLoading ? (
          <div aria-busy="true" aria-label={t('states.loading')} className="space-y-6">
            <div className="h-16 rounded-lg bg-[#D5E8E6]/70 animate-pulse" />
            <div className="h-[380px] rounded-lg bg-[#D5E8E6]/70 animate-pulse" />
          </div>
        ) : (
          <BookingWizard key={round} data={data} onRestart={() => setRound(round + 1)} />
        )}
      </div>
    </section>
  );
}

function BookingWizard({ data, onRestart }: { data: HomepageAggregateDto; onRestart: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  // The doctor lives in the address, so signing in half-way returns to the same doctor.
  const [params, setParams] = useSearchParams();
  const doctor = data.doctors.find((d) => d._id === params.get('doctor') && d.booking);
  const departmentId = doctor?.department?._id ?? params.get('department') ?? '';
  const department = data.departments.find((d) => d._id === departmentId);

  const [step, setStep] = useState(doctor ? 3 : department ? 2 : 1);
  const [patient, setPatient] = useState<PatientForm | null>(null);
  const [slot, setSlot] = useState({ date: '', time: '' });
  const onSlot = useCallback((date: string, time: string) => setSlot({ date, time }), []);
  const [consultation, setConsultation] = useState(EMPTY_CONSULTATION);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('at_hospital');
  const [consent, setConsent] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  const [awaitingPayment, setAwaitingPayment] = useState(false);
  const heading = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    heading.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const booking = useMutation({
    mutationFn: bookAppointment,
    onSuccess: ({ appointment }) => {
      setAwaitingPayment(appointment.status === 'pending_payment');
      if (appointment.status !== 'pending_payment') toast(t('booking.toasts.booked'));
      setStep(7);
    },
    onError: (err) => {
      const { code, fields } = err instanceof ApiClientError ? err : { code: '', fields: undefined };
      toast(t(appointmentErrorKey(err)), 'error');
      if (code === 'SLOT_TAKEN' || code === 'SLOT_UNAVAILABLE') {
        setSlot((s) => ({ ...s, time: '' }));
        setStep(4);
      } else if (code === 'SIGN_IN_REQUIRED') {
        void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
        setStep(3);
      } else if (Object.keys(fields ?? {}).some((f) => f.startsWith('patient'))) {
        setStep(3);
      }
    },
    onSettled: () => {
      for (const key of ['my-appointments', 'slots', 'calendar']) void queryClient.invalidateQueries({ queryKey: [key] });
    },
  });

  const fee = formatPaiseToInr(doctor?.consultationFeePaise);
  const paymentsReady = data.settings.servicesStatus.paymentsConfigured;
  const onlineAllowed = paymentsReady && Boolean(doctor?.consultationFeePaise);
  const when = slot.time ? `${formatKolkataDate(slot.date)}, ${formatTime(slot.time)}` : '';

  const submit = () => {
    setShowConsentError(!consent);
    if (!consent || !patient || !doctor) return;
    booking.mutate({
      doctorId: doctor._id,
      ...slot,
      consultationType: consultation.consultationType,
      reason: consultation.reason.trim(),
      patient: { ...patient, age: Number(patient.age) } as PatientDetails,
      paymentMethod,
      consentAcknowledged: true,
    });
  };

  if (!data.doctors.some((d) => d.booking)) {
    return (
      <Card>
        <StepIndicator step={1} locked={false} onSelect={() => {}} />
        <div className="pt-6 mt-6 border-t border-[#D5E8E6] space-y-4">
          <StepHeading title={t('booking.notOpenTitle')} body={t('booking.noDoctors')} />
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className={PRIMARY}>{t('futurePages.goToContact')}</Link>
            {user?.adminAreas.desk && <Link to="/admin/schedules" className={SECONDARY}>{t('booking.setTimings')}</Link>}
          </div>
        </div>
      </Card>
    );
  }

  let content;
  if (booking.data && step === 7) {
    content = (
      <ConfirmationStep
        booked={booking.data.appointment}
        checkout={booking.data.checkout}
        report={consultation.report}
        onSettled={() => setAwaitingPayment(false)}
        onRestart={() => {
          setParams({}, { replace: true });
          onRestart();
        }}
      />
    );
  } else if (step === 1 || !department) {
    content = (
      <DepartmentStep
        departments={data.departments}
        doctors={data.doctors}
        onSelect={(id) => {
          setParams({ department: id }, { replace: true });
          setSlot({ date: '', time: '' });
          setStep(2);
        }}
      />
    );
  } else if (step === 2 || !doctor) {
    content = (
      <DoctorStep
        doctors={data.doctors.filter((d) => d.department?._id === departmentId)}
        onBack={() => setStep(1)}
        onSelect={(id) => {
          const chosen = data.doctors.find((d) => d._id === id);
          setParams({ department: departmentId, doctor: id }, { replace: true });
          if (id !== doctor?._id) setSlot({ date: '', time: '' });
          setConsultation((c) => ({ ...c, consultationType: chosen?.booking?.consultationTypes[0] ?? 'in_person' }));
          setPaymentMethod('at_hospital');
          setStep(3);
        }}
      />
    );
  } else if (!user) {
    const from = `/book-appointment?${params}`;
    content = (
      <div className="space-y-5">
        <StepHeading title={t('booking.signInTitle')} body={t('booking.signInBody')} />
        <div className="flex flex-wrap gap-3">
          <Link to="/sign-in" state={{ from }} className={PRIMARY}>{t('nav.signIn')}</Link>
          <Link to="/register" state={{ from }} className={SECONDARY}>{t('nav.register')}</Link>
        </div>
        <StepActions onBack={() => setStep(2)} />
      </div>
    );
  } else if (step === 3) {
    content = (
      <PatientStep
        values={patient ?? { fullName: user.fullName, age: '', gender: '', phone: user.phone, email: user.email ?? '', type: '' }}
        onBack={() => setStep(2)}
        onNext={(values) => {
          setPatient(values);
          setStep(4);
        }}
      />
    );
  } else if (step === 4) {
    content = (
      <div className="space-y-5">
        <StepHeading title={t('booking.scheduleTitle')} body={t('booking.scheduleBody')} />
        <SlotPicker doctorId={doctor._id} date={slot.date} time={slot.time} onChange={onSlot} />
        <StepActions onBack={() => setStep(3)}>
          <button type="button" disabled={!slot.time} onClick={() => setStep(5)} className={PRIMARY}>
            {slot.time ? t('booking.continue') : t('booking.chooseTime')}
          </button>
        </StepActions>
      </div>
    );
  } else if (step === 5) {
    content = (
      <ConsultationStep
        values={consultation}
        offered={doctor.booking!.consultationTypes}
        onChange={(v) => setConsultation((c) => ({ ...c, ...v }))}
        onBack={() => setStep(4)}
        onNext={() => setStep(6)}
      />
    );
  } else {
    content = (
      <div className="space-y-5">
        <StepHeading title={t('booking.paymentTitle')} />
        <div className="flex items-baseline justify-between gap-4 rounded-lg bg-page p-5">
          <span className="text-[#45606A]">{t('doctors.feeLabel')}</span>
          <span className="text-2xl font-semibold text-[#0B3C49] tabular-nums">{fee ?? t('booking.feeAtDesk')}</span>
        </div>
        <ChoiceGroup
          legend={t('booking.paymentMethod')}
          name="paymentMethod"
          value={paymentMethod}
          onChange={setPaymentMethod}
          options={[
            { value: 'at_hospital', label: t('booking.methods.at_hospital'), hint: t('booking.methods.at_hospitalHint') },
            {
              value: 'online',
              label: t('booking.methods.online'),
              hint: onlineAllowed
                ? t('booking.methods.onlineHint')
                : t(paymentsReady ? 'booking.methods.onlineNoFee' : 'booking.methods.onlineClosed'),
              disabled: !onlineAllowed,
            },
          ]}
        />
        <p className="text-sm text-[#45606A]">
          {t('booking.paymentStatusLabel')}:{' '}
          <strong className="text-[#0B3C49]">
            {t(`booking.paymentStatus.${paymentMethod === 'online' ? 'pending' : doctor.consultationFeePaise === 0 ? 'not_required' : 'due_at_hospital'}`)}
          </strong>
        </p>
        {doctor.booking!.requiresApproval && (
          <p className="rounded-md bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E]">{t('booking.approvalNote')}</p>
        )}
        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 w-4 h-4 accent-[#0F766E] shrink-0" />
            <span className="text-sm leading-relaxed text-[#45606A]">{t('booking.consent')}</span>
          </label>
          {showConsentError && !consent && (
            <p role="alert" className="mt-1.5 text-xs text-[#B42318]">{t('booking.validation.consent')}</p>
          )}
        </div>
        <AuthAlert message={booking.isError ? t(appointmentErrorKey(booking.error)) : null} />
        <StepActions onBack={() => setStep(5)}>
          <button type="button" disabled={booking.isPending} onClick={submit} className={PRIMARY}>
            {booking.isPending ? t('booking.submitting') : t(paymentMethod === 'online' ? 'booking.submitOnline' : 'booking.submit')}
          </button>
        </StepActions>
      </div>
    );
  }

  const booked = step === 7;
  const summary = [
    [t('booking.steps.department'), pickLocalized(department?.name)],
    [t('booking.doctor'), pickLocalized(doctor?.name)],
    [t('booking.patientName'), patient?.fullName],
    [t('booking.when'), when],
    [t('doctors.feeLabel'), doctor && (fee ?? t('booking.feeAtDesk'))],
  ].filter(([, value]) => value);

  return (
    <>
      <Card>
        <StepIndicator step={booked && awaitingPayment ? 6 : step} complete={booked && !awaitingPayment} locked={booked || booking.isPending} onSelect={setStep} />
      </Card>
      <div className={booked ? 'max-w-[760px] mx-auto' : 'grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start'}>
        <Card>
          <div ref={heading} tabIndex={-1} className="outline-none focus-visible:outline-none">{content}</div>
        </Card>
        {!booked && (
          <aside className="space-y-4 lg:sticky lg:top-24">
            {summary.length > 0 && (
              <div className="rounded-lg bg-[#0F766E] p-5 text-white">
                <h2 className="text-base font-semibold">{t('booking.summary')}</h2>
                <dl className="mt-3 space-y-3 text-sm">
                  {summary.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-white/75">{label}</dt>
                      <dd className="font-medium break-words">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <p className="rounded-lg border border-[#B42318]/30 bg-white p-4 text-sm text-[#B42318]">{t('futurePages.emergencyCallNote')}</p>
          </aside>
        )}
      </div>
    </>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="min-w-0 rounded-lg border border-[#D5E8E6] bg-white p-5 sm:p-7">{children}</div>;
}
