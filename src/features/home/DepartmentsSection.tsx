import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { DEPARTMENT_CATEGORIES, type DepartmentCategory, type DepartmentDto, type DoctorDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { DemoContentLabel } from '../../components/DemoNotice';
import { DepartmentPhoto } from '../../components/DepartmentPhoto';
import { departmentTone } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { BTN_OUTLINE, BTN_PRIMARY, FIELD, FilterChips, Notice, Section } from '../../components/ui';

const HOME_COUNT = 6;
const matches = (department: DepartmentDto, query: string) =>
  [department.name, department.shortDescription, ...department.clinicalFocus].some((text) =>
    text.en.toLowerCase().includes(query)
  );

export function DepartmentsSection({ departments, doctors, page = false }: { departments: DepartmentDto[]; doctors: DoctorDto[]; page?: boolean }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<DepartmentCategory | ''>('');

  const query = search.trim().toLowerCase();
  const found = departments.filter((d) => (!category || d.category === category) && (!query || matches(d, query)));
  // The homepage shows a first few. Searching or filtering always shows every match.
  const visible = page || query || category ? found : found.slice(0, HOME_COUNT);
  const categories = DEPARTMENT_CATEGORIES.filter((c) => departments.some((d) => d.category === c));

  return (
    <Section
      id="departments"
      tone="teal"
      page={page}
      label={t('departments.sectionLabel')}
      title={t('departments.heading')}
      subtitle={t('departments.subtitle')}
      action={!page && { to: '/departments', label: t('departments.viewAll') }}
    >
      {departments.length === 0 ? (
        <Notice title={t('departments.emptyTitle')} body={t('departments.emptyBody')} />
      ) : (
        <div className="space-y-6">
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#45606A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('departments.searchPlaceholder')} aria-label={t('departments.searchPlaceholder')} className={FIELD} />
            </div>
            {categories.length > 1 && (
              <FilterChips
                label={t('departments.filterLabel')}
                options={(['', ...categories] as const).map((c): [string, string] => [c, t(`departments.categories.${c || 'all'}`)])}
                value={category}
                onChange={(c) => setCategory(c as DepartmentCategory | '')}
              />
            )}
          </div>
          <p role="status" className="text-sm text-[#45606A]">
            {found.length === 0 ? t('departments.noMatch') : t('departments.showing', { shown: visible.length, count: found.length })}
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visible.map((d, i) => (
              <DepartmentCard
                key={d._id}
                delay={(i % 3) * 0.08}
                department={d}
                name={pickLocalized(d.name) ?? ''}
                description={pickLocalized(d.shortDescription) ?? ''}
                openDoctors={doctors.filter((doc) => doc.booking && doc.department?._id === d._id).length}
              />
            ))}
          </ul>
          {visible.some((d) => d.photo && !d.photo.isHospital) && <p className="text-xs text-[#45606A]">{t('departments.photoNote')}</p>}
        </div>
      )}
    </Section>
  );
}

function DepartmentCard({
  department,
  name,
  description,
  openDoctors,
  delay,
}: {
  department: DepartmentDto;
  name: string;
  description: string;
  openDoctors: number;
  delay: number;
}) {
  const { t } = useTranslation();
  const tone = departmentTone(department.slug);
  const page = `/departments/${department.slug}`;
  return (
    <Reveal as="li" delay={delay}>
      <div className={`${tone.border} group h-full flex flex-col rounded-2xl border bg-white overflow-hidden shadow-[0_1px_3px_rgba(11,60,73,0.08)] hover:shadow-[0_14px_32px_rgba(11,60,73,0.14)] motion-safe:hover:-translate-y-1 transition duration-300`}>
      <Link to={page} tabIndex={-1} aria-hidden="true">
        <DepartmentPhoto
          department={department}
          sizes="(min-width: 1240px) 380px, (min-width: 1024px) 31vw, (min-width: 768px) 46vw, 94vw"
          className="transition-transform duration-500 motion-safe:group-hover:scale-105"
        />
      </Link>
      <span aria-hidden="true" className={`h-1.5 ${tone.bar}`} />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex-1 space-y-1.5">
          <h3 className={`text-lg font-semibold ${tone.text}`}>{name}</h3>
          <p className="text-sm leading-relaxed text-[#45606A]">{description}</p>
          {openDoctors > 0 && (
            <p className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${tone.soft} ${tone.text}`}>{t('booking.doctorCount', { count: openDoctors })}</p>
          )}
          {department.isDemo && <DemoContentLabel />}
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            to={page}
            aria-label={`${t('departments.viewDetails')}: ${name}`}
            className={`${BTN_OUTLINE} !px-3`}
          >
            {t('departments.viewDetails')}
          </Link>
          <Link
            to={`/book-appointment?department=${department._id}`}
            aria-label={`${t('nav.bookAppointment')}: ${name}`}
            className={`${BTN_PRIMARY} !px-3`}
          >
            {t('nav.bookAppointment')}
          </Link>
        </div>
      </div>
      </div>
    </Reveal>
  );
}
