import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check } from 'lucide-react';
import { DemoContentLabel } from '../components/DemoNotice';
import { DepartmentPhoto } from '../components/DepartmentPhoto';
import { PhotoCredit } from '../components/PhotoCredit';
import { fetchHomepageData } from '../services/api';
import { departmentTone } from '../utils/tones';
import { formatPaiseToInr, getInitials, pickLocalized } from '../utils/format';

const PRIMARY =
  'inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] text-white text-[15px] font-medium transition-colors';
const SECONDARY =
  'inline-flex items-center justify-center min-h-[46px] px-5 py-2.5 rounded-md border border-[#0B3C49]/25 bg-white text-[#0B3C49] hover:bg-page text-[15px] font-medium transition-colors cursor-pointer';

export function DepartmentPage() {
  const { slug } = useParams();
  const { t } = useTranslation();
  const { data, isError, refetch } = useQuery({ queryKey: ['public-homepage'], queryFn: fetchHomepageData, staleTime: 60_000 });
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  const back = (
    <Link to="/departments" className="inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-[#0F766E] hover:underline">
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      {t('departments.allDepartments')}
    </Link>
  );
  if (!data) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 min-h-[70vh]">
        {isError ? (
          <div role="alert" className="space-y-4">
            <p className="text-[#B42318]">{t('states.errorBody')}</p>
            <button type="button" onClick={() => void refetch()} className={SECONDARY}>{t('states.retry')}</button>
          </div>
        ) : (
          <div aria-busy="true" className="aspect-video max-h-[420px] w-full rounded-xl bg-[#D5E8E6]/70 animate-pulse" />
        )}
      </div>
    );
  }

  const department = data.departments.find((d) => d.slug === slug);
  if (!department) {
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-16 min-h-[60vh] space-y-4">
        <h1 className="text-2xl font-semibold text-[#0B3C49]">{t('departments.notFoundTitle')}</h1>
        <p className="text-[#45606A]">{t('departments.notFoundBody')}</p>
        {back}
      </div>
    );
  }

  const name = pickLocalized(department.name) ?? '';
  const doctors = data.doctors.filter((d) => d.department?._id === department._id);
  const { photo } = department;

  return (
    <article className="bg-page py-6 sm:py-10">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 space-y-8">
        {back}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <figure>
            <div className="rounded-xl overflow-hidden shadow-[0_14px_32px_rgba(11,60,73,0.14)]">
              <DepartmentPhoto department={department} sizes="(min-width: 1024px) 540px, 94vw" eager />
            </div>
            {photo?.credit && <figcaption className="mt-2 text-xs text-[#45606A]"><PhotoCredit photo={photo} /></figcaption>}
          </figure>
          <div className="space-y-5">
            <h1 className="text-3xl font-semibold text-[#0B3C49]">{name}</h1>
            {department.isDemo && <DemoContentLabel />}
            <p className={`text-lg font-medium ${departmentTone(slug).text}`}>{pickLocalized(department.shortDescription)}</p>
            <p className="text-base leading-[1.7] text-[#0B3C49]/90">{pickLocalized(department.overview)}</p>
            <div className="flex flex-wrap gap-3">
              <Link to={`/book-appointment?department=${department._id}`} className={PRIMARY}>{t('nav.bookAppointment')}</Link>
              <Link to="/contact" state={{ enquire: name }} className={SECONDARY}>{t('departments.enquireAction')}</Link>
            </div>
          </div>
        </div>

        {department.clinicalFocus.length > 0 && (
          <section className="rounded-xl border border-[#D5E8E6] bg-white p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-semibold text-[#0B3C49]">{t('departments.focusHeading')}</h2>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {department.clinicalFocus.map((item) => (
                <li key={item.en} className="flex items-start gap-2.5 text-[15px] text-[#0B3C49]">
                  <Check className={`w-4 h-4 mt-1 shrink-0 ${departmentTone(slug).text}`} aria-hidden="true" />
                  {pickLocalized(item)}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="rounded-xl border border-[#D5E8E6] bg-white p-6 sm:p-8 space-y-5">
          <h2 className="text-xl font-semibold text-[#0B3C49]">{t('departments.doctorsHeading')}</h2>
          {doctors.length === 0 ? (
            <p className="text-[#45606A]">{t('departments.noDoctors')}</p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {doctors.map((d) => (
                <li key={d._id} className="flex items-start gap-4 rounded-lg border border-[#D5E8E6] p-4">
                  <span aria-hidden="true" className="w-12 h-12 shrink-0 rounded-full bg-[#D6F0EC] text-[#0B3C49] font-semibold inline-flex items-center justify-center">
                    {getInitials(d.name.en)}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-semibold text-[#0B3C49]">{pickLocalized(d.name)}</h3>
                    <p className={`text-sm ${departmentTone(slug).text}`}>{pickLocalized(d.designation)}</p>
                    <p className="text-sm text-[#45606A]">
                      {[pickLocalized(d.consultationSchedule), formatPaiseToInr(d.consultationFeePaise)].filter(Boolean).join(' · ')}
                    </p>
                    {d.isDemo && <DemoContentLabel />}
                    {d.booking && (
                      <Link to={`/book-appointment?doctor=${d._id}`} className="inline-flex items-center min-h-[36px] text-sm font-semibold text-[#0F766E] hover:underline">
                        {t('doctors.bookCta')}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
}
