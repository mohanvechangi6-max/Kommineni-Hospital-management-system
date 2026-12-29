import { useTranslation } from 'react-i18next';
import { BadgeCheck, Building2, Eye, HeartPulse, Target } from 'lucide-react';
import type { HospitalSettingsDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { TONES } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { CARD, Section } from '../../components/ui';

export function AboutSection({ settings, page = false }: { settings: HospitalSettingsDto; page?: boolean }) {
  const { t } = useTranslation();
  const items = [
    { tone: TONES.cyan, Icon: Target, title: t('about.missionTitle'), body: pickLocalized(settings.mission) },
    { tone: TONES.teal, Icon: Eye, title: t('about.visionTitle'), body: pickLocalized(settings.vision) },
    { tone: TONES.blue, Icon: Building2, title: t('about.infrastructureTitle'), body: pickLocalized(settings.infrastructure) ?? t('about.infrastructurePending') },
    ...(page ? [{ tone: TONES.red, Icon: HeartPulse, title: t('about.approachTitle'), body: pickLocalized(settings.careApproach) }] : []),
  ];
  return (
    <Section
      id="about"
      tone="teal"
      page={page}
      label={t('about.sectionLabel')}
      title={t('about.heading')}
      action={!page && { to: '/about', label: t('common.viewMore') }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <Reveal from="left" className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-[#0B3C49] to-teal-700 p-7 sm:p-9 flex flex-col justify-between gap-8 text-white">
          <p className="text-lg leading-[1.7]">{pickLocalized(settings.aboutOverview)}</p>
          <p className="flex gap-3 border-t border-white/20 pt-5 text-sm leading-relaxed text-white/85">
            <BadgeCheck className="w-5 h-5 mt-0.5 shrink-0 text-teal-300" aria-hidden="true" />
            {t('about.verificationNote')}
          </p>
        </Reveal>
        <div className="lg:col-span-3 grid gap-4">
          {items.map(({ tone, Icon, title, body }, i) => (
            <Reveal key={title} from="right" delay={i * 0.1}>
              <div className={`h-full p-6 flex gap-5 ${CARD} ${tone.border}`}>
                <span className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center ${tone.solid}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-semibold text-[#0B3C49]">{title}</h3>
                  <p className="text-[15px] leading-[1.65] text-[#45606A] whitespace-pre-line">{body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  );
}
