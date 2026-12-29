import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Reveal } from '../../components/Reveal';
import { FilterChips } from '../../components/ui';
import { HEALTH_CONCERNS, type HealthPackageDto } from '../../services/api';
import { formatPaiseToInr, pickLocalized } from '../../utils/format';
import { toneAt } from '../../utils/tones';

const AGES: Record<string, [number, number]> = { u18: [0, 17], a18: [18, 35], a36: [36, 50], a51: [51, 65], a66: [66, 120] };

/** Uses only the age limits and concerns the medical team saved on each package. */
export function PackageFinder({ packages }: { packages: HealthPackageDto[] }) {
  const { t } = useTranslation();
  const [age, setAge] = useState('');
  const [concern, setConcern] = useState('');
  const approved = packages.filter((p) => p.concerns?.length);
  if (approved.length === 0) return null;
  const [low, high] = AGES[age] ?? [0, 0];
  const found = approved.filter((p) => p.concerns.includes(concern) && (p.minAge ?? 0) <= high && (p.maxAge ?? 120) >= low);
  return (
    <Reveal className="mb-8 rounded-3xl border border-teal-200 bg-teal-50/70 p-5 sm:p-8 space-y-5">
      <h3 className="text-xl font-semibold text-[#0B3C49]">{t('finder.title')}</h3>
      <div className="space-y-2">
        <p className="text-sm font-medium text-[#0B3C49]">{t('finder.age')}</p>
        <FilterChips label={t('finder.age')} value={age} onChange={setAge} options={Object.keys(AGES).map((k): [string, string] => [k, t(`finder.ages.${k}`)])} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-[#0B3C49]">{t('finder.concern')}</p>
        <FilterChips
          label={t('finder.concern')}
          value={concern}
          onChange={setConcern}
          options={HEALTH_CONCERNS.filter((c) => approved.some((p) => p.concerns.includes(c))).map((c): [string, string] => [c, t(`finder.concerns.${c}`)])}
        />
      </div>
      <div aria-live="polite">
        {age && concern && (found.length === 0 ? (
          <p className="text-[#45606A]">
            {t('finder.none')}{' '}
            <Link to="/contact" state={{ enquire: t('packages.sectionLabel') }} className="font-semibold text-[#0F766E] hover:underline">{t('patientInfo.ask')}</Link>
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {found.map((p, i) => (
              <li key={p._id} className={`rounded-2xl border-2 bg-white p-5 space-y-2 ${toneAt(i).border}`}>
                <p className="font-semibold text-[#0B3C49]">{pickLocalized(p.name)}</p>
                <p className={`text-lg font-semibold ${toneAt(i).text}`}>{formatPaiseToInr(p.pricePaise) ?? t('packages.pricePending')}</p>
                <Link to="/contact" state={{ enquire: p.name.en }} className="inline-block py-1 text-sm font-semibold text-[#0F766E] hover:underline">{t('packages.enquireCta')}</Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <p className="text-sm text-[#45606A]">{t('finder.note')}</p>
    </Reveal>
  );
}
