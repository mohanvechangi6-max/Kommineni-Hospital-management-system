import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, Clock, DoorOpen, FileText, ReceiptIndianRupee, ShieldCheck } from 'lucide-react';
import type { HospitalSettingsDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { TONES } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { CARD, Section } from '../../components/ui';

const ITEMS = [
  { key: 'admissionInfo', Icon: ClipboardList, tone: 'blue' },
  { key: 'dischargeInfo', Icon: DoorOpen, tone: 'green' },
  { key: 'visitingHours', Icon: Clock, tone: 'cyan' },
  { key: 'insuranceInfo', Icon: ShieldCheck, tone: 'teal' },
  { key: 'billingInfo', Icon: ReceiptIndianRupee, tone: 'blue' },
  { key: 'patientGuidelines', Icon: FileText, tone: 'green' },
] as const;

export function PatientInfoSection({ settings, page = false }: { settings: HospitalSettingsDto; page?: boolean }) {
  const { t } = useTranslation();
  return (
    <Section id="patient-info" tone="blue" page={page} label={t('patientInfo.sectionLabel')} title={t('patientInfo.heading')} subtitle={t('patientInfo.subtitle')}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {ITEMS.map(({ key, Icon, tone }, i) => {
          const text = pickLocalized(settings[key]);
          const title = t(`patientInfo.items.${key}`);
          return (
            <Reveal key={key} delay={(i % 3) * 0.08}>
              <div className={`h-full p-6 flex flex-col gap-3 ${CARD} ${TONES[tone].border}`}>
                <h3 className="flex items-center gap-3 text-lg font-semibold text-[#0B3C49]">
                  <span className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${TONES[tone].solid}`}><Icon className="w-5 h-5" aria-hidden="true" /></span>
                  {title}
                </h3>
                <p className="flex-1 text-[15px] leading-[1.6] text-[#45606A] whitespace-pre-line">{text ?? t('patientInfo.pending')}</p>
                {key === 'insuranceInfo' && settings.insurers?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-[#0B3C49]">{t('patientInfo.insurers')}</p>
                    <ul className="flex flex-wrap gap-2">
                      {settings.insurers.map((x) => <li key={x.en} className={`rounded-full px-3 py-1 text-sm ${TONES[tone].soft} ${TONES[tone].text}`}>{x.en}</li>)}
                    </ul>
                  </div>
                )}
                {!text && (
                  <Link to="/contact" state={{ enquire: title }} className={`self-start py-1 text-sm font-semibold hover:underline ${TONES[tone].text}`}>
                    {t('patientInfo.ask')}
                  </Link>
                )}
              </div>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}
