import { useTranslation } from 'react-i18next';
import type { DoctorDto, HospitalSettingsDto, PhotoDto } from '../../services/api';

/** The online patient services and the page each one opens. Used on the home page and on /services. */
export const SERVICES = [
  ['locker', '/health-locker'],
  ['video', '/doctors?type=video'],
  ['reminders', '/reminders'],
  ['opinion', '/second-opinion'],
  ['blood', '/blood-donation'],
  ['insurance', '/patient-info'],
] as const;

const photo = (file: string, alt: string, credit: string, license: string, licenseUrl: string, sourceUrl: string): PhotoDto => ({
  src: `/src/assets/images/services/${file}.webp`,
  srcSmall: `/src/assets/images/services/${file}-640.webp`,
  alt: { en: alt, te: alt },
  isHospital: false,
  credit,
  license,
  licenseUrl,
  sourceUrl,
});

/** Free-licence stock photos, labelled as illustrative. Credits are shown on /services. */
export const SERVICE_PHOTOS: Record<(typeof SERVICES)[number][0], PhotoDto> = {
  locker: photo('locker', 'Doctor’s consulting room with a desk and computer in Nagpur', 'Irshad Pathan', 'Unsplash License', 'https://unsplash.com/license', 'https://unsplash.com/photos/modern-office-with-desk-chairs-and-computer-bdeLBIPYUrE'),
  video: photo('video', 'Woman using a tablet computer in Kolkata', 'SUSHMITA NAG', 'Unsplash License', 'https://unsplash.com/license', 'https://unsplash.com/photos/a-person-holding-a-book-3NtMpcAkwQc'),
  reminders: photo('reminders', 'Strip of tablets', 'Paul Zoetemeijer', 'Unsplash License', 'https://unsplash.com/license', 'https://unsplash.com/photos/a-white-pill-pill-case-sitting-on-top-of-a-table-yccLa4T_jYg'),
  opinion: photo('opinion', 'Medical staff seeing a patient at a health camp in India', 'Ministry of Information and Broadcasting', 'GODL-India', 'https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf', 'https://commons.wikimedia.org/wiki/File:Doctors_examining_patients_in_a_free_medical_camp_during_the_Bharat_Nirman_Public_Information_Campaign_organized_by_Press_Information_Bureau,_at_Killa,_Gomati_district,_Tripura_on_January_26,_2014.jpg'),
  blood: photo('blood', 'Blood donation camp run by the Indian Navy', 'Indian Navy', 'GODL-India', 'https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf', 'https://commons.wikimedia.org/wiki/File:Commodore_Vijesh_Kumar_Garg_donating_blood_at_a_Blood_Donation_Camp.JPG'),
  insurance: photo('insurance', 'Hospital waiting area with a reception desk', 'Inodayahospitals', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0', 'https://commons.wikimedia.org/wiki/File:Outpatient_waiting_area.jpg'),
};

/** What is open right now, for the services that depend on hospital data. */
export function useServiceStatus(settings: HospitalSettingsDto, doctors: DoctorDto[]) {
  const { t } = useTranslation();
  const video = doctors.filter((d) => d.booking?.consultationTypes.includes('video')).length;
  const insurers = settings.insurers?.length ?? 0;
  const status: Record<string, string | undefined> = {
    video: video ? t('services.videoCount', { count: video }) : t('services.videoNone'),
    insurance: insurers ? t('services.insurerCount', { count: insurers }) : t('services.insurerNone'),
  };
  return status;
}
