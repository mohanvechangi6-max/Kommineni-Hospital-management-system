import { useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Play } from 'lucide-react';
import { DemoContentLabel } from '../components/DemoNotice';
import { DepartmentPhoto } from '../components/DepartmentPhoto';
import { DoctorPhoto } from '../components/DoctorPhoto';
import { BTN_OUTLINE, BTN_PRIMARY, Notice } from '../components/ui';
import { AboutSection } from '../features/home/AboutSection';
import { ArticlesSection } from '../features/home/ArticlesSection';
import { ContactSection } from '../features/home/ContactSection';
import { DepartmentsSection } from '../features/home/DepartmentsSection';
import { DoctorFacts, DoctorsSection } from '../features/home/DoctorsSection';
import { FacilitiesSection } from '../features/home/FacilitiesSection';
import { ServicesSection } from '../features/home/ServicesSection';
import { GallerySection } from '../features/home/GallerySection';
import { HealthPackagesSection } from '../features/home/HealthPackagesSection';
import { PackagesPreview } from '../features/home/PackagesPreview';
import { PatientInfoSection } from '../features/home/PatientInfoSection';
import { AppointmentAssistant } from '../features/care/AppointmentAssistant';
import { QueueSection } from '../features/home/QueueSection';
import { EventsSection } from '../features/care/EventsSection';
import { useHomepage } from '../hooks/useHomepage';
import { ApiClientError, fetchArticle, type HomepageAggregateDto } from '../services/api';
import { formatKolkataDate, pickLocalized } from '../utils/format';

/** Loads the shared website content and shows the loading and error states every page needs. */
export function WithContent({ children }: { children: (data: HomepageAggregateDto) => ReactNode }) {
  const { t } = useTranslation();
  const { data, isError, refetch } = useHomepage();
  if (data) return <>{children(data)}</>;
  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-16 min-h-[70vh]">
      {isError ? (
        <div role="alert" className="max-w-lg rounded-2xl border border-[#B42318]/30 bg-[#FEF2F2]/60 p-6 space-y-3">
          <h1 className="text-lg font-semibold text-[#0B3C49]">{t('states.errorTitle')}</h1>
          <p className="text-sm text-[#45606A]">{t('states.errorBody')}</p>
          <button type="button" onClick={() => void refetch()} className={BTN_PRIMARY}>{t('states.retry')}</button>
        </div>
      ) : (
        <div aria-busy="true" className="space-y-6">
          <p className="text-sm font-medium text-[#45606A]">{t('states.loading')}</p>
          <div className="h-10 w-2/3 rounded-md bg-[#D5E8E6] animate-pulse" />
          <div className="h-72 w-full rounded-2xl bg-page animate-pulse" />
        </div>
      )}
    </div>
  );
}

function useTop(key?: string) {
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [key]);
}

export type SiteTopic = 'assistant' | 'queue' | 'events' | 'about' | 'departments' | 'doctors' | 'services' | 'facilities' | 'packages' | 'articles' | 'gallery' | 'patient-info' | 'contact';

export function SitePage({ topic }: { topic: SiteTopic }) {
  const location = useLocation();
  const navigate = useNavigate();
  useTop(topic);
  return (
    <WithContent>
      {(data) => {
        switch (topic) {
          case 'about':
            return <AboutSection page settings={data.settings} />;
          case 'departments':
            return <DepartmentsSection page departments={data.departments} doctors={data.doctors} />;
          case 'doctors':
            return <DoctorsSection page doctors={data.doctors} departments={data.departments} />;
          case 'services':
            return <ServicesSection settings={data.settings} doctors={data.doctors} />;
          case 'facilities':
            return <FacilitiesSection page facilities={data.facilities} />;
          case 'packages':
            return data.healthPackages.length ? (
              <HealthPackagesSection
                packages={data.healthPackages}
                onEnquirePackage={(name) => navigate('/contact', { state: { enquire: name } })}
              />
            ) : (
              <PackagesPreview page packages={[]} />
            );
          case 'articles':
            return <ArticlesSection page articles={data.articles} tip={data.tip} />;
          case 'assistant':
            return <AppointmentAssistant page departments={data.departments} doctors={data.doctors} />;
          case 'queue':
            return <QueueSection page />;
          case 'events':
            return <EventsSection page events={data.events} />;
          case 'gallery':
            return <GallerySection page items={data.gallery} settings={data.settings} />;
          case 'patient-info':
            return <PatientInfoSection page settings={data.settings} />;
          case 'contact':
            return <ContactSection page settings={data.settings} prefillSubject={location.state?.enquire ?? ''} />;
        }
      }}
    </WithContent>
  );
}

function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 min-h-[40px] text-sm font-semibold text-[#0F766E] hover:underline">
      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function DoctorProfilePage() {
  const { slug } = useParams();
  const { t } = useTranslation();
  useTop(slug);
  return (
    <WithContent>
      {({ doctors }) => {
        const doctor = doctors.find((d) => d.slug === slug);
        const bio = pickLocalized(doctor?.bio);
        return (
          <article className="bg-page py-8 sm:py-12 min-h-[70vh]">
            <div className="max-w-[1040px] mx-auto px-4 sm:px-6 space-y-6">
              <BackLink to="/doctors">{t('doctors.back')}</BackLink>
              {!doctor ? (
                <Notice title={t('doctors.notFoundTitle')} body={t('doctors.notFoundBody')} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-[300px_1fr] gap-8 rounded-2xl border border-[#D5E8E6] bg-white p-5 sm:p-8">
                  <DoctorPhoto doctor={doctor} className="w-full max-w-[300px] rounded-2xl" />
                  <div className="space-y-6">
                    <div className="space-y-1.5">
                      <h1 className="text-3xl font-semibold text-[#0B3C49]">{pickLocalized(doctor.name)}</h1>
                      <p className="text-lg font-medium text-[#0F766E]">{pickLocalized(doctor.designation)}</p>
                      {doctor.department && (
                        <Link to={`/departments/${doctor.department.slug}`} className="inline-block py-1 text-sm text-[#45606A] underline underline-offset-4 hover:text-[#0F766E]">
                          {pickLocalized(doctor.department.name)}
                        </Link>
                      )}
                      {doctor.isDemo && <div><DemoContentLabel /></div>}
                    </div>
                    <DoctorFacts doctor={doctor} />
                    {bio && bio !== doctor.designation.en && (
                      <div className="space-y-2">
                        <h2 className="text-lg font-semibold text-[#0B3C49]">{t('doctors.about')}</h2>
                        <p className="leading-[1.7] text-[#45606A] whitespace-pre-line">{bio}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3">
                      <Link to={`/book-appointment?doctor=${doctor._id}`} className={BTN_PRIMARY}>{t('nav.bookAppointment')}</Link>
                      <Link to="/contact" state={{ enquire: doctor.name.en }} className={BTN_OUTLINE}>{t('nav.contact')}</Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </article>
        );
      }}
    </WithContent>
  );
}

export function ArticlePage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  useTop(slug);
  const { data: article, error, refetch } = useQuery({
    queryKey: ['article', slug],
    queryFn: () => fetchArticle(slug),
    retry: (count, err) => !(err instanceof ApiClientError && err.status === 404) && count < 1,
  });
  const missing = error instanceof ApiClientError && error.status === 404;
  return (
    <article className="bg-page py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 space-y-6">
        <BackLink to="/articles">{t('articles.back')}</BackLink>
        {missing ? (
          <Notice title={t('articles.notFoundTitle')} body={t('articles.notFoundBody')} />
        ) : error ? (
          <div role="alert" className="space-y-4">
            <p className="text-[#B42318]">{t('states.errorBody')}</p>
            <button type="button" onClick={() => void refetch()} className={BTN_OUTLINE}>{t('states.retry')}</button>
          </div>
        ) : !article ? (
          <div aria-busy="true" className="h-72 rounded-2xl bg-page animate-pulse" />
        ) : (
          <>
            <header className="space-y-3">
              <p className="text-sm text-[#45606A]">
                {pickLocalized(article.category)} · {formatKolkataDate(article.publishedAt)} · {t('articles.readMinutes', { minutes: article.readingMinutes })}
              </p>
              <h1 className="text-3xl sm:text-4xl font-semibold leading-tight text-[#0B3C49]">{pickLocalized(article.title)}</h1>
              <p className="text-sm font-medium text-[#0F766E]">{t('articles.reviewedBy', { name: article.authorLabel.en })}</p>
              {article.isDemo && <DemoContentLabel />}
            </header>
            {article.photo && (
              <div className="rounded-2xl overflow-hidden">
                <DepartmentPhoto department={article} sizes="(min-width: 760px) 720px, 94vw" eager />
              </div>
            )}
            <p className="text-lg leading-[1.7] text-[#0B3C49]">{pickLocalized(article.excerpt)}</p>
            <div className="text-[17px] leading-[1.8] text-[#2C4A52] whitespace-pre-line">{pickLocalized(article.body)}</div>
            {article.videoUrl && (
              <a href={article.videoUrl} target="_blank" rel="noreferrer" className={BTN_PRIMARY}>
                <Play className="w-4 h-4" aria-hidden="true" />
                {t('articles.watch')}
              </a>
            )}
            <p className="border-t border-[#D5E8E6] pt-5 text-sm text-[#45606A]">{t('articles.disclaimer')}</p>
          </>
        )}
      </div>
    </article>
  );
}
