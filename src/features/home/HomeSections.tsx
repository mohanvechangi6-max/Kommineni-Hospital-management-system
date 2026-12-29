import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import { DemoContentLabel } from '../../components/DemoNotice';
import { CallLink } from '../../components/CallLink';
import { DepartmentPhoto } from '../../components/DepartmentPhoto';
import { DoctorPhoto } from '../../components/DoctorPhoto';
import leaderPhoto from '../../assets/images/doctors/veera-sankara-rao.webp';
import leaderPhotoSmall from '../../assets/images/doctors/veera-sankara-rao-480.webp';
import { useAuth } from '../../hooks/useAuth';
import { SERVICE_PHOTOS, SERVICES, useServiceStatus } from './services';
import { fetchMyAppointments, type ArticleDto, type DepartmentDto, type DoctorDto, type FacilityDto, type HealthTipDto, type HospitalEventDto, type HospitalSettingsDto, type TestimonialDto } from '../../services/api';
import { formatKolkataDate, formatTime, pickLocalized } from '../../utils/format';
import { currentVisit, JOURNEY_STEPS, journeyStates } from '../care/journey';
import { accent, Heartbeat, HomeSection, DISPLAY, EASE, Line, Rise, SMALL, WordReveal, WRAP } from './motion';

const TITLE = `text-xl sm:text-2xl lg:text-3xl leading-[1.15] ${DISPLAY}`;
const BODY = 'text-[15px] sm:text-base leading-relaxed text-[var(--muted,#45606A)]';
const MORE = 'inline-flex items-center gap-2 min-h-[46px] px-6 rounded-full border border-[var(--edge,#0B3C4959)] text-sm font-semibold text-[var(--ink,#0B3C49)] hover:bg-[#0F766E] hover:border-[#0F766E] hover:text-white transition-colors';
const num = (i: number) => String(i + 1).padStart(2, '0');
const tint = (i: number) => ({ '--accent': accent(i) }) as React.CSSProperties;

/** Light box colours, one per row, each with a darker shade of it for the number and hover. */
const BOXES = [
  { fill: '#D3F0EA', accent: '#0B5F59' },
  { fill: '#D9E8FB', accent: '#0A558E' },
  { fill: '#E5DEFA', accent: '#5B3A9E' },
  { fill: '#FCE6C9', accent: '#874508' },
  { fill: '#FADCE6', accent: '#9D2456' },
  { fill: '#DDF0D0', accent: '#2F6114' },
];
const boxAt = (i: number) => BOXES[i % BOXES.length];

/** Large link row: the title moves right and takes its accent colour on hover. With `box` it sits in its own light coloured box instead of between lines. */
function LinkRow({ index, to, state, title, detail, aside, box, children }: { index: number; to: string; state?: object; title: string; detail?: ReactNode; aside?: ReactNode; box?: (typeof BOXES)[number]; children?: ReactNode }) {
  return (
    <li style={box ? ({ '--accent': box.accent } as React.CSSProperties) : tint(index)}>
      {!box && <Line />}
      <Rise>
        <Link
          to={to}
          state={state}
          style={box && { backgroundColor: box.fill }}
          className={`group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-3 sm:gap-x-6 hover:text-[var(--accent)] focus-visible:text-[var(--accent)] transition-colors duration-300 ${box ? 'rounded-2xl px-4 sm:px-6 lg:px-8 py-5 lg:py-6 text-[#0B3C49]' : 'py-6 lg:py-8 text-[var(--ink,#0B3C49)]'}`}
        >
          <span className="text-sm tabular-nums text-[var(--accent)]">{num(index)}</span>
          <span className="lg:flex lg:items-center lg:justify-between lg:gap-10 transition-transform duration-500 motion-safe:group-hover:translate-x-4">
            <span className={`block ${TITLE}`}>{title}</span>
            {detail && <span className={`block mt-1 lg:mt-0 lg:max-w-[34ch] lg:text-right ${BODY}`}>{detail}</span>}
          </span>
          <span className="flex items-center gap-4 lg:gap-8">
            {aside && <span className={`hidden md:block text-right ${SMALL}`}>{aside}</span>}
            <span className="w-11 h-11 lg:w-12 lg:h-12 rounded-full border border-[var(--edge,#0B3C4959)] flex items-center justify-center transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:border-[var(--accent)] group-hover:text-[var(--on-accent,#FFFFFF)]">
              <ArrowUpRight className="w-5 h-5 transition-transform duration-300 motion-safe:group-hover:rotate-45" aria-hidden="true" />
            </span>
          </span>
        </Link>
      </Rise>
      {children}
    </li>
  );
}

function Accordion({ items, prefix }: { items: { title: string; body: ReactNode }[]; prefix: string }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="space-y-3 lg:space-y-4">
      {items.map(({ title, body }, i) => {
        const active = open === i;
        const box = boxAt(i);
        return (
          <li key={title} style={{ '--accent': box.accent, backgroundColor: box.fill } as React.CSSProperties} className="rounded-2xl">
            <h3>
              <button
                type="button"
                id={`${prefix}-b${i}`}
                aria-expanded={active}
                aria-controls={`${prefix}-p${i}`}
                onClick={() => setOpen(active ? -1 : i)}
                className={`group w-full grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-3 sm:gap-x-6 rounded-2xl px-4 sm:px-6 lg:px-8 py-5 lg:py-6 text-left cursor-pointer transition-colors duration-300 hover:text-[var(--accent)] ${active ? 'text-[var(--accent)]' : 'text-[#0B3C49]'}`}
              >
                <span className="text-sm tabular-nums text-[var(--accent)]">{num(i)}</span>
                <span className={`${TITLE} transition-transform duration-500 ${active ? 'motion-safe:translate-x-3' : 'motion-safe:group-hover:translate-x-3'}`}>{title}</span>
                <span className={`w-11 h-11 lg:w-12 lg:h-12 rounded-full border flex items-center justify-center transition-all duration-500 ${active ? 'rotate-45 bg-[var(--accent)] border-[var(--accent)] text-white' : 'border-[var(--edge,#0B3C4959)]'}`}>
                  <Plus className="w-5 h-5" aria-hidden="true" />
                </span>
              </button>
            </h3>
            <motion.div
              id={`${prefix}-p${i}`}
              role="region"
              aria-labelledby={`${prefix}-b${i}`}
              inert={!active}
              initial={false}
              animate={{ height: active ? 'auto' : 0, opacity: active ? 1 : 0 }}
              transition={{ duration: 0.55, ease: EASE }}
              className="overflow-hidden"
            >
              <div className={`pl-16 pr-4 sm:pl-[5.25rem] sm:pr-6 lg:pl-[5.75rem] pb-8 max-w-[70ch] space-y-4 whitespace-pre-line ${BODY}`}>{body}</div>
            </motion.div>
          </li>
        );
      })}
    </ul>
  );
}

export function Manifesto({ settings, doctors }: { settings: HospitalSettingsDto; doctors: DoctorDto[] }) {
  const { t } = useTranslation();
  return (
    <section id="home-start" aria-label={t('home.manifesto.label')} className={`scroll-mt-20 py-16 lg:py-24 ${WRAP}`}>
      <p className={SMALL}>01 — {t('home.manifesto.label')}</p>
      <div className="mt-10 grid lg:grid-cols-[1fr_1.35fr] gap-x-12 xl:gap-x-16 gap-y-14">
        <div className="lg:sticky lg:top-28 self-start">
          <WordReveal text={t('home.manifesto.text')} className={`text-3xl sm:text-4xl leading-[1.25] text-[var(--ink,#0B3C49)] ${DISPLAY}`} />
        </div>
        <Leader settings={settings} doctors={doctors} />
      </div>
    </section>
  );
}

const PERSON_NAME = `mt-5 sm:mt-7 text-lg sm:text-2xl xl:text-3xl leading-[1.2] text-[var(--ink,#0B3C49)] group-hover:text-[var(--strong,#0B5F59)] transition-colors duration-300 ${DISPLAY}`;
const PERSON_ROLE = 'mt-2 text-sm sm:text-base font-semibold text-[var(--strong,#0B5F59)]';
const PERSON_TEXT = 'transition-transform duration-500 motion-safe:group-hover:translate-x-2 sm:motion-safe:group-hover:translate-x-4';
const PERSON_ZOOM = 'transition-transform duration-700 motion-safe:group-hover:scale-105';
const PERSON_SIZES = '(min-width: 1024px) 360px, 46vw';

/**
 * The managing director with the first published doctors beside him. Same hover as the department cards below.
 * Address and phone come from the hospital settings, so they always match the contact section.
 */
function Leader({ settings, doctors }: { settings: HospitalSettingsDto; doctors: DoctorDto[] }) {
  const { t } = useTranslation();
  const address = pickLocalized(settings.address);
  const phone = settings.receptionPhone;
  const term = `mb-1.5 ${SMALL}`;
  return (
    <div>
      <ul className="grid grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-10">
        <li className="group">
          <Rise className="rounded-2xl overflow-hidden">
            <img
              src={leaderPhoto}
              srcSet={`${leaderPhotoSmall} 480w, ${leaderPhoto} 800w`}
              sizes="(min-width: 1024px) 450px, 58vw"
              width={800}
              height={1000}
              alt={t('home.leader.photoAlt')}
              loading="lazy"
              decoding="async"
              className={`w-full aspect-[4/5] object-cover ${PERSON_ZOOM}`}
            />
          </Rise>
          <div className={PERSON_TEXT}>
            <h2 className={PERSON_NAME}>{t('home.leader.name')}</h2>
            <p className={PERSON_ROLE}>{t('home.leader.role')}</p>
            <p className={`mt-0.5 ${BODY}`}>{t('home.leader.speciality')}</p>
          </div>
        </li>
        {doctors.slice(0, 3).map((d) => (
          <li key={d._id} className="group">
            <Link to={`/doctors/${d.slug}`} className="block">
              <Rise delay={0.1} className="rounded-2xl overflow-hidden">
                <DoctorPhoto doctor={d} sizes={PERSON_SIZES} className={PERSON_ZOOM} />
              </Rise>
              <div className={PERSON_TEXT}>
                <h2 className={PERSON_NAME}>{pickLocalized(d.name)}</h2>
                <p className={PERSON_ROLE}>{pickLocalized(d.designation)}</p>
                <p className={`mt-0.5 ${BODY}`}>{d.qualifications.join(', ') || pickLocalized(d.department?.name)}</p>
                {d.isDemo && <DemoContentLabel />}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <dl className="mt-8 pt-6 border-t border-[var(--line,#0B3C4926)] grid grid-cols-2 gap-x-8 gap-y-5">
        {address && (
          <div className="col-span-2">
            <dt className={term}>{t('home.leader.address')}</dt>
            <dd className={BODY}>{address}</dd>
          </div>
        )}
        <div>
          <dt className={term}>{t('home.leader.hours')}</dt>
          <dd className={BODY}>{t('home.leader.hoursValue')}</dd>
        </div>
        {phone && (
          <div>
            <dt className={term}>{t('home.leader.phone')}</dt>
            <dd className={BODY}>
              <CallLink number={phone} className="font-semibold text-[var(--strong,#0B5F59)] underline underline-offset-4">{phone}</CallLink>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

const QUICK = [
  ['book', '/book-appointment'],
  ['doctor', '/doctors'],
  ['departments', '/departments'],
  ['reports', '/health-locker'],
  ['portal', '/account'],
  ['contact', '/contact'],
] as const;

export function QuickList() {
  const { t } = useTranslation();
  return (
    <section id="quick" aria-label={t('quick.title')}>
      <Heartbeat className="pt-6 text-[#DC2626]" />
      <div className={`pt-8 pb-16 lg:pb-24 ${WRAP}`}>
        <h2 className={`mb-6 ${SMALL}`}>02 — {t('quick.title')}</h2>
        <ul className="space-y-3 lg:space-y-4">
          {QUICK.map(([key, to], i) => <LinkRow key={key} index={i} to={to} box={boxAt(i)} title={t(`quick.items.${key}.title`)} detail={t(`quick.items.${key}.body`)} />)}
        </ul>
      </div>
    </section>
  );
}

/** The first departments in the hospital's own order; the rest are one click away. */
export function DepartmentsList({ departments }: { departments: DepartmentDto[] }) {
  const { t } = useTranslation();
  if (departments.length === 0) return null;
  return (
    <HomeSection id="departments" number="03" label={t('nav.departments')} title={t('home.departments.title')} outline={t('home.departments.outline')} aside={<Link to="/departments" className="hover:text-[var(--strong,#0B5F59)] underline underline-offset-4">{t('home.departments.viewAll', { count: departments.length })}</Link>}>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
        {departments.slice(0, 8).map((d, i) => (
          <li key={d._id}>
            <Rise delay={(i % 4) * 0.1}>
              <Link to={`/departments/${d.slug}`} className="group block text-[var(--ink,#0B3C49)] hover:text-[var(--strong,#0B5F59)]">
                <span className="block rounded-xl overflow-hidden">
                  <DepartmentPhoto department={d} sizes="(min-width: 1024px) 320px, (min-width: 640px) 46vw, 94vw" className="transition-transform duration-700 motion-safe:group-hover:scale-105" />
                </span>
                <span className={`block mt-4 text-2xl transition-colors ${DISPLAY}`}>{pickLocalized(d.name)}</span>
                <span className={`block mt-1.5 ${BODY}`}>{pickLocalized(d.shortDescription)}</span>
              </Link>
            </Rise>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}

export function JourneyList() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const mine = useQuery({ queryKey: ['my-appointments'], queryFn: fetchMyAppointments, enabled: Boolean(user) });
  const visit = user ? currentVisit(mine.data) : null;
  const states = visit && journeyStates(visit);
  return (
    <HomeSection id="journey" number="04" label={t('journey.sectionLabel')} title={t('home.journey.title')} outline={t('home.journey.outline')}>
      {visit && (
        <p className={`mb-8 ${BODY}`}>
          <strong className="text-[var(--ink,#0B3C49)]">{t('journey.yours')}</strong> {[pickLocalized(visit.doctor?.name), `${formatKolkataDate(visit.date)}, ${formatTime(visit.time)}`, visit.referenceId].filter(Boolean).join(' · ')}
        </p>
      )}
      <ol className="grid sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-10">
        {JOURNEY_STEPS.map((key, i) => {
          const state = states?.[key];
          return (
            <li key={key} style={tint(i)} aria-current={state === 'current' ? 'step' : undefined}>
              <span aria-hidden="true" className="relative block h-px bg-[var(--line,#0B3C4926)]">
                <motion.span initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '0px 0px -80px 0px' }} transition={{ duration: 0.7, delay: i * 0.3, ease: EASE }} className={`absolute inset-0 origin-left bg-[var(--accent)] ${state === 'upcoming' || state === 'skipped' ? 'opacity-25' : ''}`} />
                <span className="absolute left-0 -top-1.5 w-3 h-3 rounded-full bg-[var(--accent)]" />
              </span>
              <Rise delay={i * 0.12} className="pt-7">
                <span className="block text-sm tabular-nums text-[var(--accent)]">{num(i)}</span>
                <span className={`block mt-2 text-2xl lg:text-3xl text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{t(`journey.steps.${key}.title`)}</span>
                <span className={`block mt-2 ${BODY}`}>
                  {!state ? t(`journey.steps.${key}.body`) : key === 'followUp' && visit?.followUpDate ? formatKolkataDate(visit.followUpDate) : t(`journey.state.${state}`)}
                </span>
              </Rise>
            </li>
          );
        })}
      </ol>
      <div className="mt-12">
        <Link to={user ? (visit ? '/account' : '/book-appointment') : '/sign-in'} state={user ? undefined : { from: '/account' }} className={MORE}>
          {t(user ? (visit ? 'journey.open' : 'nav.bookAppointment') : 'journey.signIn')}
        </Link>
      </div>
    </HomeSection>
  );
}

export function ServicesList({ settings, doctors }: { settings: HospitalSettingsDto; doctors: DoctorDto[] }) {
  const { t } = useTranslation();
  const status = useServiceStatus(settings, doctors);
  return (
    <HomeSection id="services" number="05" aside={<Link to="/services" className="hover:text-[var(--strong,#0B5F59)] underline underline-offset-4">{t('nav.services')}</Link>} label={t('services.sectionLabel')} title={t('home.services.title')} outline={t('home.services.outline')}>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
        {SERVICES.map(([key, to], i) => (
          <li key={key} style={tint(i)}>
            <Rise delay={(i % 3) * 0.1}>
              <Link to={to} className="group block text-[var(--ink,#0B3C49)] hover:text-[var(--strong,#0B5F59)]">
                <span className="block rounded-xl overflow-hidden">
                  <DepartmentPhoto department={{ photo: SERVICE_PHOTOS[key] }} sizes="(min-width: 1024px) 430px, (min-width: 640px) 46vw, 94vw" className="transition-transform duration-700 motion-safe:group-hover:scale-105" />
                </span>
                <span className={`block mt-4 text-2xl transition-colors ${DISPLAY}`}>{t(`services.items.${key}.title`)}</span>
                <span className={`block mt-1.5 ${BODY}`}>{t(`services.items.${key}.body`)}</span>
                {status[key] && <span className="block mt-1.5 text-sm font-medium text-[var(--accent)]">{status[key]}</span>}
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
                  {t(`services.items.${key}.action`)}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            </Rise>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}

const PLANNED = ['icu', 'theatre', 'lab', 'radiology', 'rooms', 'pharmacy', 'ambulance', 'physio'] as const;

export function FacilitiesList({ facilities }: { facilities: FacilityDto[] }) {
  const { t } = useTranslation();
  return (
    <HomeSection id="facilities" number="06" label={t('facilities.sectionLabel')} title={t('home.facilities.title')} outline={t('home.facilities.outline')} aside={<Link to="/facilities" className="hover:text-[var(--strong,#0B5F59)] underline underline-offset-4">{t('facilities.viewAll')}</Link>}>
      {facilities.length === 0 ? (
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--line,#0B3C4926)] border border-[var(--line,#0B3C4926)]">
          {PLANNED.map((key, i) => (
            <li key={key} style={tint(i)} className="bg-[var(--panel,#FFFFFF)] p-6 lg:p-8 space-y-2">
              <p className={`text-xl lg:text-2xl text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{t(`facilities.planned.${key}`)}</p>
              <p className="text-sm text-[var(--accent)]">{t('common.toBeConfirmed')}</p>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {facilities.slice(0, 8).map((f, i) => (
            <li key={f._id} style={tint(i)} className="group">
              <motion.div initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }} viewport={{ once: true }} transition={{ duration: 1.1, delay: (i % 4) * 0.12, ease: EASE }} className="rounded-xl overflow-hidden">
                <DepartmentPhoto department={f} sizes="(min-width: 1024px) 320px, (min-width: 640px) 46vw, 94vw" className="transition-transform duration-700 motion-safe:group-hover:scale-105" />
              </motion.div>
              <Rise delay={0.15} className="pt-5">
                <span className="block text-sm text-[var(--accent)]">{pickLocalized(f.category)}</span>
                <span className={`block mt-1 text-2xl text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{pickLocalized(f.name)}</span>
                <span className={`block mt-2 ${BODY}`}>{pickLocalized(f.summary)}</span>
                {f.isDemo && <span className="block mt-3"><DemoContentLabel /></span>}
              </Rise>
            </li>
          ))}
        </ul>
      )}
    </HomeSection>
  );
}

export function WhyList({ settings }: { settings: HospitalSettingsDto }) {
  const { t } = useTranslation();
  const facts = settings.capabilities ?? [];
  return (
    <HomeSection id="why-choose-us" number="07" label={t('why.sectionLabel')} title={t('home.why.title')} outline={t('home.why.outline')}>
      <div className="grid lg:grid-cols-[1fr_1.3fr] gap-12 lg:gap-20">
        <Rise className="lg:sticky lg:top-28 self-start">
          <span className={`block ${BODY}`}>{t('why.subtitle')}</span>
          <span className={`block mt-8 mb-3 text-xl text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{t('why.capabilitiesTitle')}</span>
          {facts.length === 0 ? <span className={`block ${BODY}`}>{t('why.capabilitiesPending')}</span> : facts.map((c) => <span key={c.en} className={`block py-1 ${BODY}`}>✦ {pickLocalized(c)}</span>)}
        </Rise>
        <ul className="space-y-3 lg:space-y-4">
          {(['patient', 'doctors', 'infrastructure', 'appointments'] as const).map((key, i) => (
            <li key={key}>
              <Rise className="rounded-2xl px-5 sm:px-6 lg:px-8 py-6 lg:py-7" style={{ backgroundColor: boxAt(i).fill }}>
                <span style={{ color: boxAt(i).accent }} className={`block text-2xl lg:text-3xl ${DISPLAY}`}>{t(`why.items.${key}.title`)}</span>
                <span className={`block mt-2 ${BODY}`}>{t(`why.items.${key}.body`)}</span>
              </Rise>
            </li>
          ))}
        </ul>
      </div>
    </HomeSection>
  );
}

const Empty = ({ title, body }: { title: string; body: string }) => (
  <div className="border-y border-[var(--line,#0B3C4926)] py-8 space-y-1">
    <p className={`text-2xl text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{title}</p>
    <p className={BODY}>{body}</p>
  </div>
);

export function AwarenessList({ articles, tip }: { articles: ArticleDto[]; tip: HealthTipDto | null }) {
  const { t } = useTranslation();
  return (
    <HomeSection id="articles" number="08" label={t('articles.sectionLabel')} title={t('home.awareness.title')} outline={t('home.awareness.outline')} aside={articles.length > 0 && <Link to="/articles" className="hover:text-[var(--strong,#0B5F59)] underline underline-offset-4">{t('articles.viewAll')}</Link>}>
      {tip && (
        <Rise className="mb-12 rounded-2xl bg-[#0F766E] p-7 sm:p-10 text-white">
          <span className="block text-sm font-semibold">✦ {t('tip.label')}</span>
          <span className={`block mt-3 text-2xl sm:text-3xl ${DISPLAY}`}>{pickLocalized(tip.title)}</span>
          <span className="block mt-2 max-w-[60ch] text-lg whitespace-pre-line">{pickLocalized(tip.body)}</span>
          <span className="block mt-4 text-sm">{t('articles.reviewedBy', { name: tip.reviewedBy.en })}</span>
          {tip.isDemo && <span className="block mt-3"><DemoContentLabel className="bg-white" /></span>}
        </Rise>
      )}
      {articles.length === 0 ? (
        <Empty title={t('articles.emptyTitle')} body={t('articles.emptyBody')} />
      ) : (
        <ul>
          {articles.slice(0, 4).map((a, i) => (
            <LinkRow key={a._id} index={i} to={`/articles/${a.slug}`} title={pickLocalized(a.title) ?? ''} aside={<>{pickLocalized(a.category)}<br />{t('articles.readMinutes', { minutes: a.readingMinutes })}</>} />
          ))}
          <li aria-hidden="true"><Line /></li>
        </ul>
      )}
    </HomeSection>
  );
}

export function EventsList({ events }: { events: HospitalEventDto[] }) {
  const { t } = useTranslation();
  return (
    <HomeSection id="events" number="09" label={t('events.sectionLabel')} title={t('home.events.title')} outline={t('home.events.outline')} aside={events.length > 0 && <Link to="/events" className="hover:text-[var(--strong,#0B5F59)] underline underline-offset-4">{t('events.viewAll')}</Link>}>
      {events.length === 0 ? (
        <Empty title={t('events.emptyTitle')} body={t('events.emptyBody')} />
      ) : (
        <ul>
          {events.slice(0, 4).map((e, i) => (
            <LinkRow
              key={e._id}
              index={i}
              to="/events"
              title={pickLocalized(e.name) ?? ''}
              detail={<>{formatKolkataDate(e.date)}, {pickLocalized(e.timing)}<br />{pickLocalized(e.location)}</>}
              aside={<>{t(`events.types.${e.type}`)}{e.isFree && <><br />{t('events.free')}</>}</>}
            />
          ))}
          <li aria-hidden="true"><Line /></li>
        </ul>
      )}
    </HomeSection>
  );
}

export function StoriesList({ testimonials }: { testimonials: TestimonialDto[] }) {
  const { t } = useTranslation();
  return (
    <HomeSection id="testimonials" number="10" label={t('testimonials.sectionLabel')} title={t('home.stories.title')} outline={t('home.stories.outline')}>
      {testimonials.length === 0 ? (
        <Empty title={t('testimonials.emptyTitle')} body={t('testimonials.emptyBody')} />
      ) : (
        <div className="grid md:grid-cols-2 gap-x-12">
          {testimonials.slice(0, 4).map((item, i) => (
            <figure key={item._id} style={tint(i)}>
              <Line />
              <Rise className="py-9">
                <span aria-hidden="true" className={`block text-6xl leading-none text-[var(--accent)] ${DISPLAY}`}>“</span>
                <blockquote className={`text-xl sm:text-2xl leading-snug text-[var(--ink,#0B3C49)] ${DISPLAY}`}>{pickLocalized(item.quote)}</blockquote>
                <figcaption className={`mt-5 ${BODY}`}>
                  {pickLocalized(item.patientDisplayName)}, {pickLocalized(item.departmentLabel)}. {t('testimonials.consentNote')}.
                  {item.isDemo && <span className="block mt-2"><DemoContentLabel /></span>}
                </figcaption>
              </Rise>
            </figure>
          ))}
        </div>
      )}
      <p className={`mt-6 ${BODY}`}>{t('testimonials.subtitle')}</p>
    </HomeSection>
  );
}

const INFO = ['admissionInfo', 'dischargeInfo', 'visitingHours', 'insuranceInfo', 'billingInfo', 'patientGuidelines'] as const;

export function InfoList({ settings }: { settings: HospitalSettingsDto }) {
  const { t } = useTranslation();
  return (
    <HomeSection id="patient-info" number="11" label={t('patientInfo.sectionLabel')} title={t('home.info.title')} outline={t('home.info.outline')}>
      <Accordion
        prefix="info"
        items={INFO.map((key) => {
          const text = pickLocalized(settings[key]);
          const title = t(`patientInfo.items.${key}`);
          return {
            title,
            body: (
              <>
                <p>{text ?? t('patientInfo.pending')}</p>
                {key === 'insuranceInfo' && settings.insurers?.length > 0 && <p>{t('patientInfo.insurers')}: {settings.insurers.map((x) => x.en).join(', ')}</p>}
                {!text && <Link to="/contact" state={{ enquire: title }} className={MORE}>{t('patientInfo.ask')}</Link>}
              </>
            ),
          };
        })}
      />
    </HomeSection>
  );
}
