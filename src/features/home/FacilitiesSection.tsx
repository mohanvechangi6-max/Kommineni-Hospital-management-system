import { useTranslation } from 'react-i18next';
import { Activity, Ambulance, BedDouble, Dumbbell, FlaskConical, HeartPulse, Pill, ScanLine } from 'lucide-react';
import type { FacilityDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { TONES, toneAt } from '../../utils/tones';
import { DemoContentLabel } from '../../components/DemoNotice';
import { DepartmentPhoto } from '../../components/DepartmentPhoto';
import { PhotoCredit } from '../../components/PhotoCredit';
import { Reveal } from '../../components/Reveal';
import { CARD, PendingBadge, Section } from '../../components/ui';

/** Shown as unconfirmed until the hospital publishes its first real facility. */
const PLANNED = [
  { key: 'icu', Icon: HeartPulse, tone: 'red' },
  { key: 'theatre', Icon: Activity, tone: 'teal' },
  { key: 'lab', Icon: FlaskConical, tone: 'cyan' },
  { key: 'radiology', Icon: ScanLine, tone: 'blue' },
  { key: 'rooms', Icon: BedDouble, tone: 'blue' },
  { key: 'pharmacy', Icon: Pill, tone: 'green' },
  { key: 'ambulance', Icon: Ambulance, tone: 'cyan' },
  { key: 'physio', Icon: Dumbbell, tone: 'teal' },
] as const;

export function FacilitiesSection({ facilities, page = false }: { facilities: FacilityDto[]; page?: boolean }) {
  const { t } = useTranslation();
  const shown = page ? facilities : facilities.slice(0, 8);
  return (
    <Section
      id="facilities"
      tone="teal"
      page={page}
      label={t('facilities.sectionLabel')}
      title={t('facilities.heading')}
      subtitle={t('facilities.subtitle')}
      action={!page && { to: '/facilities', label: t('facilities.viewAll') }}
    >
      {facilities.length === 0 ? (
        <>
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {PLANNED.map(({ key, Icon, tone }, i) => (
              <Reveal as="li" key={key} delay={(i % 4) * 0.07}>
                <div className={`h-full p-5 sm:p-6 space-y-3 ${CARD} ${TONES[tone].border}`}>
                  <span className={`w-12 h-12 rounded-full flex items-center justify-center ${TONES[tone].solid}`}>
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <h3 className="font-semibold text-[#0B3C49]">{t(`facilities.planned.${key}`)}</h3>
                  <PendingBadge>{t('common.toBeConfirmed')}</PendingBadge>
                </div>
              </Reveal>
            ))}
          </ul>
          <p className="mt-6 text-sm text-[#45606A]">{t('common.placeholderNote')}</p>
        </>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {shown.map((f, i) => (
            <Reveal as="li" key={f._id} delay={(i % 3) * 0.08}>
              <div className={`group h-full overflow-hidden ${CARD} ${toneAt(i).border}`}>
                <DepartmentPhoto
                  department={f}
                  sizes="(min-width: 1024px) 390px, (min-width: 768px) 46vw, 94vw"
                  className="transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
                <span aria-hidden="true" className={`block h-1.5 ${toneAt(i).bar}`} />
                <div className="p-6 space-y-2.5">
                  <p className={`text-xs font-semibold ${toneAt(i).text}`}>{pickLocalized(f.category)}</p>
                  <h3 className="text-lg font-semibold text-[#0B3C49]">{pickLocalized(f.name)}</h3>
                  <p className="text-sm leading-relaxed text-[#45606A]">{pickLocalized(f.summary)}</p>
                  {page && f.highlights.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-sm text-[#0B3C49]">
                      {f.highlights.map((h) => <li key={h.en}>{pickLocalized(h)}</li>)}
                    </ul>
                  )}
                  {f.isDemo && <DemoContentLabel />}
                  {page && f.photo?.credit && <p className="text-xs text-[#45606A]"><PhotoCredit photo={f.photo} /></p>}
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  );
}
