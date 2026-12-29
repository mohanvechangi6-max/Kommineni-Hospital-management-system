import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock, MapPin } from 'lucide-react';
import { DemoContentLabel } from '../../components/DemoNotice';
import { Reveal } from '../../components/Reveal';
import { CARD_SHAPE, Notice, Section } from '../../components/ui';
import type { HospitalEventDto } from '../../services/api';
import { formatKolkataDate, pickLocalized } from '../../utils/format';
import { TONES } from '../../utils/tones';

const TYPE_TONE = { camp: TONES.green, awareness: TONES.blue, vaccination: TONES.teal };

export function EventsSection({ events, page = false }: { events: HospitalEventDto[]; page?: boolean }) {
  const { t } = useTranslation();
  return (
    <Section
      id="events"
      tone="teal"
      page={page}
      label={t('events.sectionLabel')}
      title={t('events.heading')}
      subtitle={t('events.subtitle')}
      action={!page && events.length > 3 && { to: '/events', label: t('events.viewAll') }}
    >
      {events.length === 0 ? (
        <Notice title={t('events.emptyTitle')} body={t('events.emptyBody')} />
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(page ? events : events.slice(0, 3)).map((e, i) => {
            const tone = TYPE_TONE[e.type];
            const [day, month] = formatKolkataDate(e.date).split(' ');
            return (
              <Reveal as="li" key={e._id} delay={(i % 3) * 0.08}>
                <article className={`h-full p-6 flex flex-col gap-4 ${CARD_SHAPE} ${tone.border} bg-white`}>
                  <div className="flex items-start gap-4">
                    <time dateTime={e.date} className={`w-16 shrink-0 rounded-xl py-2 text-center font-semibold ${tone.solid}`}>
                      <span className="block text-2xl leading-tight">{day}</span>
                      <span className="block text-sm">{month}</span>
                    </time>
                    <div className="space-y-1">
                      <p className={`text-sm font-semibold ${tone.text}`}>{t(`events.types.${e.type}`)}{e.isFree && ` · ${t('events.free')}`}</p>
                      <h3 className="text-lg font-semibold leading-snug text-[#0B3C49]">{pickLocalized(e.name)}</h3>
                      {e.isDemo && <DemoContentLabel />}
                    </div>
                  </div>
                  <p className="flex-1 text-sm leading-relaxed text-[#45606A] whitespace-pre-line">{pickLocalized(e.summary)}</p>
                  <div className="space-y-1.5 text-sm text-[#0B3C49]">
                    <p className="flex gap-2"><Clock className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />{pickLocalized(e.timing)}</p>
                    <p className="flex gap-2"><MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />{pickLocalized(e.location)}</p>
                  </div>
                  <Link to="/contact" state={{ enquire: e.name.en }} aria-label={`${t('events.ask')}: ${e.name.en}`} className={`self-start py-1 text-sm font-semibold hover:underline ${tone.text}`}>{t('events.ask')}</Link>
                </article>
              </Reveal>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
