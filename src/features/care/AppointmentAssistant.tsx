import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Phone, Search } from 'lucide-react';
import { CallLink } from '../../components/CallLink';
import { Reveal } from '../../components/Reveal';
import { BTN_OUTLINE, BTN_PRIMARY, FIELD, Section } from '../../components/ui';
import type { DepartmentDto, DoctorDto } from '../../services/api';
import { getInitials, pickLocalized } from '../../utils/format';
import { departmentTone } from '../../utils/tones';
import { departmentFor, matchProblems, type Problem } from './problems';

/** Fixed rules in the browser. What the visitor types is not sent or stored anywhere. */
export function AppointmentAssistant({ departments, doctors, page = false }: { departments: DepartmentDto[]; doctors: DoctorDto[]; page?: boolean }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null);
  const [urgent, setUrgent] = useState<boolean | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const matches = matchProblems(text);
  const warnings = t('assistant.warnings', { returnObjects: true }) as string[];

  useEffect(() => {
    if (problem) panel.current?.focus({ preventScroll: true });
  }, [problem, urgent]);
  const choose = (next: Problem | null) => {
    setProblem(next);
    setUrgent(null);
  };

  return (
    <Section page={page} id="assistant" tone="green" label={t('assistant.sectionLabel')} title={t('assistant.heading')} subtitle={t('assistant.subtitle')}>
      <Reveal className="rounded-3xl border border-emerald-200 bg-white p-5 sm:p-8">
        {!problem ? (
          <div className="space-y-5">
            <div className="relative max-w-lg">
              <Search className="w-4 h-4 text-[#45606A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('assistant.placeholder')} aria-label={t('assistant.placeholder')} className={FIELD} />
            </div>
            {matches.length === 0 && <p role="status" className="text-[#45606A]">{t('assistant.noMatch')}</p>}
            <ul className="flex flex-wrap gap-2.5">
              {(matches.length ? matches : matchProblems('').slice(-1)).map((p) => {
                const tone = departmentTone(p.slugs[0]);
                return (
                  <li key={p.key}>
                    <button type="button" onClick={() => choose(p)} className={`min-h-[46px] px-5 rounded-full border text-[15px] font-medium text-[#0B3C49] hover:text-white transition-colors cursor-pointer ${tone.border} ${tone.soft} ${tone.hover}`}>
                      {t(`assistant.problems.${p.key}`)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div ref={panel} tabIndex={-1} className="space-y-5 outline-none">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#45606A]">
              <span>{t('assistant.chosen')} <strong className="text-[#0B3C49]">{t(`assistant.problems.${problem.key}`)}</strong></span>
              <button type="button" onClick={() => choose(null)} className="py-1 text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer">{t('assistant.change')}</button>
            </p>
            {urgent === null ? (
              <>
                <h3 className="text-xl font-semibold text-[#0B3C49]">{t('assistant.warningTitle')}</h3>
                <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-1.5 list-disc pl-5 text-[#0B3C49]">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={() => setUrgent(true)} className={`${BTN_PRIMARY} !bg-[#B42318] hover:!bg-[#912018]`}>{t('assistant.yes')}</button>
                  <button type="button" onClick={() => setUrgent(false)} className={BTN_OUTLINE}>{t('assistant.no')}</button>
                </div>
              </>
            ) : urgent ? (
              <div role="alert" className="rounded-2xl bg-red-50 border border-red-200 p-6 space-y-4">
                <h3 className="text-xl font-semibold text-[#B42318]">{t('assistant.urgentTitle')}</h3>
                <p className="text-[#0B3C49]">{t('assistant.urgentBody')}</p>
                <CallLink number="112" className={`${BTN_PRIMARY} !bg-[#B42318] hover:!bg-[#912018]`}><Phone className="w-4 h-4" aria-hidden="true" />{t('emergency.callNumber', { number: '112' })}</CallLink>
              </div>
            ) : (
              <Suggestion problem={problem} departments={departments} doctors={doctors} />
            )}
          </div>
        )}
        <p className="mt-6 border-t border-[#D5E8E6] pt-4 text-sm text-[#45606A]">{t('assistant.disclaimer')}</p>
      </Reveal>
    </Section>
  );
}

function Suggestion({ problem, departments, doctors }: { problem: Problem; departments: DepartmentDto[]; doctors: DoctorDto[] }) {
  const { t } = useTranslation();
  const department = departmentFor(problem, departments);
  if (!department) {
    return (
      <div className="space-y-4">
        <h3 className="text-xl font-semibold text-[#0B3C49]">{t('assistant.noDepartment')}</h3>
        <Link to="/contact" state={{ enquire: t(`assistant.problems.${problem.key}`) }} className={BTN_PRIMARY}>{t('patientInfo.ask')}</Link>
      </div>
    );
  }
  const tone = departmentTone(department.slug);
  const list = doctors.filter((d) => d.department?._id === department._id);
  const bookable = list.filter((d) => d.booking);
  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border-2 p-5 space-y-2 ${tone.border} ${tone.soft}`}>
        <p className="text-sm text-[#45606A]">{t('assistant.suggested')}</p>
        <h3 className={`text-2xl font-semibold ${tone.text}`}>{pickLocalized(department.name)}</h3>
        <p className="text-[#45606A]">{pickLocalized(department.shortDescription)}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          {bookable.length > 0 && <Link to={`/book-appointment?department=${department._id}`} className={BTN_PRIMARY}>{t('nav.bookAppointment')}</Link>}
          <Link to={`/departments/${department.slug}`} className={BTN_OUTLINE}>{t('departments.viewDetails')}</Link>
        </div>
      </div>
      {list.length === 0 ? (
        <p className="text-[#45606A]">{t('departments.noDoctors')}</p>
      ) : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.slice(0, 3).map((d) => (
            <li key={d._id} className="flex items-center gap-4 rounded-2xl border border-[#D5E8E6] p-4">
              <span aria-hidden="true" className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center text-lg font-semibold ${tone.solid}`}>{getInitials(d.name.en)}</span>
              <div className="min-w-0">
                <p className="font-semibold text-[#0B3C49]">{pickLocalized(d.name)}</p>
                <p className="text-sm text-[#45606A]">{pickLocalized(d.designation)}</p>
                <Link to={d.booking ? `/book-appointment?doctor=${d._id}` : `/doctors/${d.slug}`} className={`inline-block py-1 text-sm font-semibold hover:underline ${tone.text}`}>
                  {t(d.booking ? 'booking.chooseDoctor' : 'doctors.viewProfile')}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
