import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ContactSection } from '../features/home/ContactSection';
import { HeroSection } from '../features/home/HeroSection';
import {
  AwarenessList,
  DepartmentsList,
  EventsList,
  FacilitiesList,
  InfoList,
  JourneyList,
  Manifesto,
  QuickList,
  ServicesList,
  StoriesList,
  WhyList,
} from '../features/home/HomeSections';
import { Marquee } from '../features/home/motion';
import type { HomepageAggregateDto } from '../services/api';
import { WithContent } from './SitePages';

export const HomePage = () => <WithContent>{(data) => <Sections data={data} />}</WithContent>;

function Sections({ data }: { data: HomepageAggregateDto }) {
  const { t } = useTranslation();
  const { hash, state } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo({ top: 0 });
  }, [hash]);
  const { settings } = data;
  return (
    <div className="bg-page">
      <HeroSection />
      <Marquee items={t('home.marquee', { returnObjects: true }) as string[]} />
      <Manifesto settings={settings} doctors={data.doctors} />
      <QuickList />
      {data.departments.length > 0 && <Marquee items={data.departments.map((d) => d.name.en)} />}
      <DepartmentsList departments={data.departments} />
      <JourneyList />
      <ServicesList settings={settings} doctors={data.doctors} />
      <FacilitiesList facilities={data.facilities} />
      <WhyList settings={settings} />
      <AwarenessList articles={data.articles} tip={data.tip} />
      <EventsList events={data.events} />
      <StoriesList testimonials={data.testimonials} />
      <InfoList settings={settings} />
      <div className="px-2 sm:px-6 py-6">
        <div className="rounded-3xl overflow-hidden">
          <ContactSection settings={settings} prefillSubject={state?.enquire ?? ''} />
        </div>
      </div>
    </div>
  );
}
