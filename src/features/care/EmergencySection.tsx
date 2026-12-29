import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Ambulance, ListChecks, MapPin, Phone, Siren } from 'lucide-react';
import { CallLink } from '../../components/CallLink';
import { Reveal } from '../../components/Reveal';
import type { HospitalSettingsDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';

const CALL =
  'inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-full bg-[#B42318] hover:bg-[#912018] text-white font-semibold tabular-nums transition-colors';
const ALT =
  'inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-full border-2 border-[#B42318]/40 text-[#B42318] hover:bg-red-50 font-semibold transition-colors';

function Card({ Icon, title, children }: { Icon: typeof Phone; title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 flex flex-col gap-3">
      <h2 className="flex items-center gap-2.5 font-semibold text-[#0B3C49]">
        <Icon className="w-5 h-5 shrink-0 text-[#B42318]" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </div>
  );
}

export function EmergencySection({ settings }: { settings: HospitalSettingsDto }) {
  const { t } = useTranslation();
  const national = settings.nationalEmergencyNumber || '112';
  const own = settings.emergencyInstructions?.map((x) => x.en) ?? [];
  const steps = own.length ? own : (t('emergency.steps', { returnObjects: true }) as string[]);
  const address = pickLocalized(settings.address);
  return (
    <section id="emergency" aria-labelledby="emergency-title" className="scroll-mt-20 bg-[#B42318]">
      <Reveal className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-5">
        <h1 id="emergency-title" className="flex items-center gap-3 text-2xl font-semibold text-white">
          <Siren className="w-7 h-7" aria-hidden="true" />
          {t('emergency.title')}
        </h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card Icon={Phone} title={t('emergency.call')}>
            <CallLink number={national} className={CALL}>{t('emergency.callNumber', { number: national })}</CallLink>
            {settings.emergencyPhone ? (
              <CallLink number={settings.emergencyPhone} className={ALT}>{settings.emergencyPhone}</CallLink>
            ) : (
              <p className="text-sm text-[#45606A]">{t('emergency.hospitalPending')}</p>
            )}
          </Card>
          <Card Icon={Ambulance} title={t('emergency.ambulance')}>
            {settings.ambulancePhone ? (
              <CallLink number={settings.ambulancePhone} className={CALL}>{settings.ambulancePhone}</CallLink>
            ) : (
              <p className="text-sm text-[#45606A]">{t('emergency.ambulancePending')}</p>
            )}
          </Card>
          <Card Icon={MapPin} title={t('emergency.location')}>
            <p className="text-sm text-[#45606A] whitespace-pre-line">{address ?? t('emergency.locationPending')}</p>
            {settings.mapDirectionsUrl ? (
              <a href={settings.mapDirectionsUrl} target="_blank" rel="noreferrer" className={ALT}>{t('contact.directions')}</a>
            ) : (
              <Link to="/contact" className={ALT}>{t('nav.contact')}</Link>
            )}
          </Card>
          <Card Icon={ListChecks} title={t('emergency.whatToDo')}>
            <ol className="list-decimal pl-5 space-y-1 text-sm text-[#0B3C49]">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </Card>
        </div>
      </Reveal>
    </section>
  );
}
