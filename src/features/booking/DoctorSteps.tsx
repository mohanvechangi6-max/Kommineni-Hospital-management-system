import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { DemoContentLabel } from '../../components/DemoNotice';
import type { DepartmentDto, DoctorDto } from '../../services/api';
import { formatPaiseToInr, getInitials, pickLocalized } from '../../utils/format';
import { PRIMARY, StepActions, StepHeading } from './ui';

export function DepartmentStep({
  departments,
  doctors,
  onSelect,
}: {
  departments: DepartmentDto[];
  doctors: DoctorDto[];
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  const openCount = (id: string) => doctors.filter((d) => d.booking && d.department?._id === id).length;

  return (
    <div className="space-y-5">
      <StepHeading title={t('booking.departmentTitle')} body={t('booking.departmentBody')} />
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Departments that can be booked now come first. */}
        {[...departments].sort((a, b) => Number(openCount(b._id) > 0) - Number(openCount(a._id) > 0)).map((d) => {
          const count = openCount(d._id);
          return (
            <li key={d._id}>
              <button
                type="button"
                disabled={count === 0}
                onClick={() => onSelect(d._id)}
                className="w-full h-full text-left rounded-lg border border-[#B3CECB] p-4 flex items-start justify-between gap-3 enabled:hover:border-[#0F766E] enabled:hover:bg-page enabled:cursor-pointer disabled:bg-page disabled:border-[#D5E8E6] transition-colors"
              >
                <span className="space-y-1">
                  <span className="block font-semibold text-[#0B3C49]">{pickLocalized(d.name)}</span>
                  <span className="block text-sm text-[#45606A]">{pickLocalized(d.shortDescription)}</span>
                  <span className={`block text-xs font-semibold ${count ? 'text-[#0F766E]' : 'text-[#45606A]'}`}>
                    {count ? t('booking.doctorCount', { count }) : t('booking.departmentClosed')}
                  </span>
                  {d.isDemo && <DemoContentLabel />}
                </span>
                {count > 0 && <ChevronRight className="w-5 h-5 mt-0.5 shrink-0 text-[#0F766E]" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DoctorStep({ doctors, onBack, onSelect }: { doctors: DoctorDto[]; onBack: () => void; onSelect: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-5">
      <StepHeading title={t('booking.doctorTitle')} body={doctors.length > 0 ? t('booking.doctorBody') : t('booking.noDoctorsHere')} />
      {doctors.length === 0 && (
        <Link to="/contact" className={PRIMARY}>
          {t('futurePages.goToContact')}
        </Link>
      )}
      <ul className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {doctors.map((d) => (
          <li key={d._id} className="rounded-lg border border-[#B3CECB] p-5 flex flex-col gap-4">
            <div className="flex items-start gap-4">
              <span aria-hidden="true" className="w-14 h-14 shrink-0 rounded-full bg-[#D6F0EC] text-[#0B3C49] font-semibold text-lg inline-flex items-center justify-center">
                {getInitials(d.name.en)}
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 className="text-lg font-semibold text-[#0B3C49]">{pickLocalized(d.name)}</h3>
                <p className="text-sm font-medium text-[#0F766E]">{pickLocalized(d.designation)}</p>
                {d.qualifications.length > 0 && <p className="text-sm text-[#45606A]">{d.qualifications.join(', ')}</p>}
                {d.isDemo && <DemoContentLabel />}
              </div>
            </div>
            <dl className="text-sm space-y-1.5 text-[#0B3C49]">
              <Line label={t('doctors.scheduleLabel')} value={pickLocalized(d.consultationSchedule)} />
              <Line label={t('doctors.languagesLabel')} value={d.languagesSpoken.join(', ')} />
              <Line label={t('doctors.feeLabel')} value={formatPaiseToInr(d.consultationFeePaise) ?? t('booking.feeAtDesk')} />
            </dl>
            {d.booking ? (
              <button type="button" onClick={() => onSelect(d._id)} className={`${PRIMARY} mt-auto`}>
                {t('booking.chooseDoctor')}
              </button>
            ) : (
              <p className="mt-auto text-sm text-[#45606A]">{t('booking.doctorClosed')}</p>
            )}
          </li>
        ))}
      </ul>
      <StepActions onBack={onBack} />
    </div>
  );
}

function Line({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-[#45606A]">{label}:</dt>
      <dd>{value}</dd>
    </div>
  );
}
