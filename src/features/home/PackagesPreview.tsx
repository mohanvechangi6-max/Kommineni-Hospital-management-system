import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, Droplets, Flower2, HeartPulse, ShieldPlus, Stethoscope } from 'lucide-react';
import type { HealthPackageDto } from '../../services/api';
import { formatPaiseToInr, pickLocalized } from '../../utils/format';
import { TONES, toneAt } from '../../utils/tones';
import { DemoContentLabel } from '../../components/DemoNotice';
import { Reveal } from '../../components/Reveal';
import { PackageFinder } from '../care/PackageFinder';
import { BTN_OUTLINE, CARD_SHAPE, PendingBadge, Section } from '../../components/ui';

/** Shown as unconfirmed until the hospital publishes its first real package. */
const PLANNED = [
  { key: 'general', Icon: Stethoscope, tone: 'green' },
  { key: 'full', Icon: Activity, tone: 'blue' },
  { key: 'cardiac', Icon: HeartPulse, tone: 'red' },
  { key: 'diabetes', Icon: Droplets, tone: 'cyan' },
  { key: 'women', Icon: Flower2, tone: 'green' },
  { key: 'senior', Icon: ShieldPlus, tone: 'teal' },
] as const;

export function PackagesPreview({ packages, page = false }: { packages: HealthPackageDto[]; page?: boolean }) {
  const { t } = useTranslation();
  return (
    <Section id="packages" tone="cyan" page={page} label={t('packages.sectionLabel')} title={t('packages.heading')} subtitle={t('packages.subtitle')}>
      <PackageFinder packages={packages} />
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {packages.length === 0
          ? PLANNED.map(({ key, Icon, tone }, i) => (
              <Reveal as="li" key={key} delay={(i % 3) * 0.08}>
                <div className={`h-full p-6 space-y-3 ${CARD_SHAPE} ${TONES[tone].border} ${TONES[tone].soft}`}>
                  <span className={`w-12 h-12 rounded-full flex items-center justify-center ${TONES[tone].solid}`}><Icon className="w-6 h-6" aria-hidden="true" /></span>
                  <h3 className="text-lg font-semibold text-[#0B3C49]">{t(`packages.planned.${key}`)}</h3>
                  <p className="text-sm text-[#45606A]">{t('packages.plannedBody')}</p>
                  <PendingBadge>{t('common.toBeConfirmed')}</PendingBadge>
                </div>
              </Reveal>
            ))
          : packages.slice(0, 6).map((p, i) => (
              <Reveal as="li" key={p._id} delay={(i % 3) * 0.08}>
                <div className={`h-full p-6 flex flex-col gap-4 ${CARD_SHAPE} ${toneAt(i).border} ${toneAt(i).soft}`}>
                  <div className="flex-1 space-y-2">
                    {p.isDemo && <DemoContentLabel />}
                    <h3 className="text-lg font-semibold text-[#0B3C49]">{pickLocalized(p.name)}</h3>
                    <p className="text-sm text-[#45606A]">{pickLocalized(p.audience)}</p>
                    <p className={`text-sm font-medium ${toneAt(i).text}`}>{t('packages.testsCount', { count: p.includedTests.length })}</p>
                  </div>
                  <p className={`text-2xl font-semibold tabular-nums ${toneAt(i).text}`}>{formatPaiseToInr(p.pricePaise) ?? t('packages.pricePending')}</p>
                  <Link to="/packages" aria-label={`${t('packages.viewDetails')}: ${p.name.en}`} className={BTN_OUTLINE}>{t('packages.viewDetails')}</Link>
                </div>
              </Reveal>
            ))}
      </ul>
    </Section>
  );
}
