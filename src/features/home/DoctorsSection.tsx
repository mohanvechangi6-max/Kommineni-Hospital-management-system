import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Video } from 'lucide-react';
import type { DepartmentDto, DoctorDto } from '../../services/api';
import { formatPaiseToInr, pickLocalized } from '../../utils/format';
import { departmentTone } from '../../utils/tones';
import { DemoContentLabel } from '../../components/DemoNotice';
import { DoctorPhoto } from '../../components/DoctorPhoto';
import { Reveal } from '../../components/Reveal';
import { BTN_OUTLINE, BTN_PRIMARY, CARD, FIELD, FilterChips, Notice, Section } from '../../components/ui';

const HOME_COUNT = 4;

export function DoctorsSection({ doctors, departments, page = false }: { doctors: DoctorDto[]; departments: DepartmentDto[]; page?: boolean }) {
  const { t } = useTranslation();
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [params, setParams] = useSearchParams();
  const offersVideo = (d: DoctorDto) => Boolean(d.booking?.consultationTypes.includes('video'));
  const videoOnly = page && params.get('type') === 'video';
  // Offer only the departments that have a doctor to show.
  const used = departments.filter((d) => doctors.some((doc) => doc.department?._id === d._id));
  const query = search.trim().toLowerCase();
  const found = doctors.filter(
    (d) =>
      (!videoOnly || offersVideo(d)) &&
      (!department || d.department?._id === department) &&
      (!query || [d.name.en, d.designation.en, d.department?.name.en ?? '', ...d.qualifications].some((x) => x.toLowerCase().includes(query)))
  );
  const shown = page ? found : found.slice(0, HOME_COUNT);

  return (
    <Section
      id="doctors"
      tone="blue"
      page={page}
      label={t('doctors.sectionLabel')}
      title={t('doctors.heading')}
      subtitle={t('doctors.subtitle')}
      action={!page && doctors.length > 0 && { to: '/doctors', label: t('doctors.viewAll') }}
    >
      {doctors.length === 0 ? (
        <Notice title={t('doctors.emptyTitle')} body={t('doctors.emptyBody')} />
      ) : (
        <div className="space-y-8">
          <div className="space-y-4">
            {page && (
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#45606A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('doctors.searchPlaceholder')} aria-label={t('doctors.searchPlaceholder')} className={FIELD} />
              </div>
            )}
            {page && (videoOnly || doctors.some(offersVideo)) && (
              <button type="button" aria-pressed={videoOnly} onClick={() => setParams(videoOnly ? {} : { type: 'video' }, { replace: true })} className={`${BTN_OUTLINE} ${videoOnly ? '!bg-sky-700 !border-sky-700 !text-white' : ''}`}>
                <Video className="w-4 h-4" aria-hidden="true" />
                {t('doctors.videoOnly')}
              </button>
            )}
            {used.length > 1 && (
              <FilterChips
                label={t('departments.filterLabel')}
                options={[['', t('doctors.allDepartments')], ...used.map((d): [string, string] => [d._id, pickLocalized(d.name) ?? ''])]}
                value={department}
                onChange={setDepartment}
              />
            )}
          </div>
          {shown.length === 0 && <p role="status" className="text-[#45606A]">{t('doctors.noMatch')}</p>}
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {shown.map((d, i) => (
              <Reveal as="li" key={d._id} delay={(i % 4) * 0.08}>
                <DoctorCard doctor={d} />
              </Reveal>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

export function DoctorFacts({ doctor }: { doctor: DoctorDto }) {
  const { t } = useTranslation();
  const rows = [
    [t('doctors.qualificationsLabel'), doctor.qualifications.join(', ')],
    [t('doctors.experienceLabel'), doctor.experienceYears ? t('doctors.experience', { count: doctor.experienceYears }) : ''],
    [t('doctors.scheduleLabel'), pickLocalized(doctor.consultationSchedule)],
    [t('doctors.languagesLabel'), doctor.languagesSpoken.join(', ')],
    [t('doctors.feeLabel'), formatPaiseToInr(doctor.consultationFeePaise) ?? t('doctors.feeUnpublished')],
  ].filter(([, value]) => value);
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-[#45606A]">{label}</dt>
          <dd className="font-medium text-[#0B3C49]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DoctorCard({ doctor }: { doctor: DoctorDto }) {
  const { t } = useTranslation();
  const name = pickLocalized(doctor.name) ?? '';
  const tone = departmentTone(doctor.department?.slug);
  return (
    <article className={`h-full overflow-hidden flex flex-col ${CARD} ${tone.border}`}>
      <DoctorPhoto doctor={doctor} className="!aspect-[4/3]" />
      <span aria-hidden="true" className={`h-1.5 ${tone.bar}`} />
      <div className="flex-1 flex flex-col gap-4 p-5">
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-[#0B3C49]">{name}</h3>
          <p className={`text-sm font-medium ${tone.text}`}>{pickLocalized(doctor.designation)}</p>
          {doctor.department && <p className="text-xs text-[#45606A]">{pickLocalized(doctor.department.name)}</p>}
          {doctor.booking?.consultationTypes.includes('video') && <p className="flex items-center gap-1.5 text-sm font-medium text-sky-700"><Video className="w-4 h-4" aria-hidden="true" />{t('doctors.video')}</p>}
          {doctor.isDemo && <DemoContentLabel />}
        </div>
        <div className="flex-1"><DoctorFacts doctor={doctor} /></div>
        <div className="grid gap-2">
          <Link to={`/book-appointment?doctor=${doctor._id}`} aria-label={`${t('nav.bookAppointment')}: ${name}`} className={BTN_PRIMARY}>{t('nav.bookAppointment')}</Link>
          <Link to={`/doctors/${doctor.slug}`} aria-label={`${t('doctors.viewProfile')}: ${name}`} className={BTN_OUTLINE}>{t('doctors.viewProfile')}</Link>
        </div>
      </div>
    </article>
  );
}
