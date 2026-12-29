import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { useHomepage } from '../hooks/useHomepage';
import { pickLocalized } from '../utils/format';
import { BrandMark } from './BrandMark';
import { CallLink } from './CallLink';

const LINK = 'inline-block py-0.5 hover:text-white hover:underline underline-offset-4 transition-colors';

function Column({ title, className = '', children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <div className="text-[13px] leading-5 text-white/80">{children}</div>
    </div>
  );
}

export function Footer() {
  const { t } = useTranslation();
  const { data } = useHomepage();
  const settings = data?.settings;
  const list = (links: [to: string, label: string][], className = '') => (
    <ul className={className}>
      {links.map(([to, label]) => (
        <li key={to}><Link to={to} className={LINK}>{label}</Link></li>
      ))}
    </ul>
  );
  const social = [
    ['Facebook', settings?.facebookUrl],
    ['Instagram', settings?.instagramUrl],
    ['YouTube', settings?.youtubeUrl],
    ['LinkedIn', settings?.linkedinUrl],
  ].filter((x): x is [string, string] => Boolean(x[1]));

  return (
    <footer className="on-dark bg-[#06333A] text-white">
      <div aria-hidden="true" className="h-1 bg-gradient-to-r from-[#18A999] to-[#1685D5]" />
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-4">
        <div className="grid grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.6fr_auto] gap-x-6 gap-y-5 lg:gap-x-8">
          <div className="space-y-2 col-span-2 lg:col-span-1">
            <BrandMark inverted compact />
            <p className="text-[13px] leading-5 text-white/80 max-w-sm">{t('footer.description')}</p>
            {social.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 text-[13px] text-white/80">
                {social.map(([name, url]) => (
                  <li key={name}><a href={url} target="_blank" rel="noreferrer" className={LINK}>{name}</a></li>
                ))}
              </ul>
            )}
          </div>
          <Column title={t('footer.quickLinksTitle')}>
            {list([['/', t('nav.home')], ['/about', t('nav.about')], ['/facilities', t('nav.facilities')], ['/gallery', t('nav.gallery')], ['/articles', t('nav.articles')], ['/events', t('events.sectionLabel')]])}
          </Column>
          <Column title={t('footer.departmentsTitle')}>
            {list([
              ...(data?.departments ?? []).slice(0, 5).map((d): [string, string] => [`/departments/${d.slug}`, pickLocalized(d.name) ?? '']),
              ['/departments', t('departments.viewAll')],
            ])}
          </Column>
          <Column title={t('footer.patientAccessTitle')} className="col-span-2 lg:col-span-1">
            {list([
              ['/book-appointment', t('nav.bookAppointment')],
              ['/doctors', t('nav.doctors')],
              ['/packages', t('nav.packages')],
              ['/queue', t('queue.sectionLabel')],
              ['/health-locker', t('locker.title')],
              ['/reminders', t('reminders.title')],
              ['/second-opinion', t('opinion.title')],
              ['/blood-donation', t('blood.title')],
              ['/patient-info', t('nav.patientInfo')],
            ], 'grid grid-cols-2 gap-x-6')}
          </Column>
          <Column title={t('footer.contactTitle')} className="col-span-2 lg:col-span-1 lg:max-w-64">
            <div className="space-y-0.5">
              <p className="whitespace-pre-line">{pickLocalized(settings?.address) ?? `${t('contact.addressLabel')}: ${t('contact.detailsComingSoon')}`}</p>
              {settings?.receptionPhone && <div><CallLink number={settings.receptionPhone} className={LINK}>{settings.receptionPhone}</CallLink></div>}
              {settings?.email && <p><a href={`mailto:${settings.email}`} className={`${LINK} wrap-anywhere`}>{settings.email}</a></p>}
              <CallLink number="112" className="flex items-center gap-2 py-0.5 font-semibold text-white hover:underline">
                <Phone className="w-4 h-4 text-[#FCA5A5]" aria-hidden="true" />
                {t('nav.emergency')}
              </CallLink>
              <p className="text-xs leading-4">{t('footer.emergencyReminder')}</p>
            </div>
          </Column>
        </div>
        <div className="mt-5 pt-3 pr-14 border-t border-white/15 flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-x-5 gap-y-1 text-xs text-white/75">
          <p>{t('footer.copyright', { year: new Date().getFullYear() })}</p>
          <p>{t('footer.legalPending')}</p>
          <p className="flex gap-5">
            <Link to="/legal" className={LINK}>{t('footer.privacy')}</Link>
            <Link to="/legal#terms" className={LINK}>{t('footer.terms')}</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
