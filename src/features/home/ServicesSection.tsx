import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, BellRing, Droplets, FolderHeart, ShieldCheck, Stethoscope, Video } from 'lucide-react';
import type { DoctorDto, HospitalSettingsDto } from '../../services/api';
import { toneAt } from '../../utils/tones';
import { DepartmentPhoto } from '../../components/DepartmentPhoto';
import { PhotoCredit } from '../../components/PhotoCredit';
import { Reveal } from '../../components/Reveal';
import { CARD, Section } from '../../components/ui';
import { SERVICE_PHOTOS, SERVICES, useServiceStatus } from './services';

const ICONS = { locker: FolderHeart, video: Video, reminders: BellRing, opinion: Stethoscope, blood: Droplets, insurance: ShieldCheck };

export function ServicesSection({ settings, doctors }: { settings: HospitalSettingsDto; doctors: DoctorDto[] }) {
  const { t } = useTranslation();
  const status = useServiceStatus(settings, doctors);
  return (
    <Section id="services" tone="teal" page label={t('services.sectionLabel')} title={t('services.heading')} subtitle={t('services.subtitle')}>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {SERVICES.map(([key, to], i) => {
          const Icon = ICONS[key];
          return (
            <Reveal as="li" key={key} delay={(i % 3) * 0.08}>
              <div className={`h-full flex flex-col overflow-hidden ${CARD} ${toneAt(i).border}`}>
                <Link to={to} className="group flex-1 flex flex-col">
                  <span className="block overflow-hidden">
                    <DepartmentPhoto department={{ photo: SERVICE_PHOTOS[key] }} sizes="(min-width: 1024px) 390px, (min-width: 640px) 46vw, 94vw" className="transition-transform duration-500 motion-safe:group-hover:scale-105" />
                  </span>
                  <span className="flex-1 flex flex-col gap-3 p-6 pb-3">
                    <h2 className="flex items-center gap-3 text-lg font-semibold text-[#0B3C49]">
                      <span className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${toneAt(i).solid}`}>
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      {t(`services.items.${key}.title`)}
                    </h2>
                    <span className="text-sm leading-relaxed text-[#45606A]">{t(`services.items.${key}.body`)}</span>
                    {status[key] && <span className={`text-sm font-medium ${toneAt(i).text}`}>{status[key]}</span>}
                    <span className="mt-auto pt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#0F766E] group-hover:underline">
                      {t(`services.items.${key}.action`)}
                      <ArrowRight className="w-4 h-4 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </span>
                </Link>
                <p className="px-6 pb-5 text-xs text-[#45606A]"><PhotoCredit photo={SERVICE_PHOTOS[key]} /></p>
              </div>
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}
