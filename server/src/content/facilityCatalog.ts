import { DEPARTMENT_PHOTOS, type StockPhoto } from './departmentPhotos.ts';

type Text = { en: string; te: string };
export interface CatalogFacility {
  slug: string;
  name: Text;
  category: Text;
  summary: Text;
  stockPhoto?: StockPhoto;
  imagePath?: string;
}

const photo = (file: string, alt: string, rest: Pick<StockPhoto, 'credit' | 'license' | 'licenseUrl' | 'sourceUrl'>): StockPhoto => ({
  src: `/src/assets/images/facilities/${file}.webp`,
  srcSmall: `/src/assets/images/facilities/${file}-640.webp`,
  alt: { en: alt, te: alt },
  ...rest,
});

/**
 * The facilities the hospital owner confirmed. The wording explains what each one is for; it makes
 * no claim about bed counts, equipment, opening hours or response times.
 */
export const FACILITY_CATALOG: CatalogFacility[] = [
  {
    slug: 'icu',
    name: { en: 'ICU', te: 'ఐసీయూ' },
    category: { en: 'Critical care', te: 'అత్యవసర సంరక్షణ' },
    summary: { en: 'Close monitoring and support for patients who are seriously ill.', te: 'తీవ్ర అనారోగ్యంతో ఉన్న రోగులకు నిశిత పర్యవేక్షణ, సహాయం.' },
    stockPhoto: DEPARTMENT_PHOTOS['critical-care-medicine'],
  },
  {
    slug: 'operation-theatre',
    name: { en: 'Operation Theatre', te: 'ఆపరేషన్ థియేటర్' },
    category: { en: 'Surgery', te: 'శస్త్రచికిత్స' },
    summary: { en: 'A dedicated space where surgeries are carried out.', te: 'శస్త్రచికిత్సలు చేసే ప్రత్యేక గది.' },
    stockPhoto: { ...DEPARTMENT_PHOTOS.urology, alt: { en: 'Operating theatre at a hospital in Ahmedabad', te: 'Operating theatre at a hospital in Ahmedabad' } },
  },
  {
    slug: 'diagnostic-laboratory',
    name: { en: 'Diagnostic Laboratory', te: 'డయాగ్నోస్టిక్ ల్యాబ్' },
    category: { en: 'Diagnostics', te: 'రోగ నిర్ధారణ' },
    summary: { en: 'Blood and other sample tests that your doctor asks for.', te: 'మీ డాక్టర్ సూచించిన రక్త, ఇతర నమూనా పరీక్షలు.' },
    stockPhoto: photo('laboratory', 'Laboratory worker examining a sample in Hyderabad', {
      credit: 'Bhupathi Srinu',
      license: 'Unsplash License',
      licenseUrl: 'https://unsplash.com/license',
      sourceUrl: 'https://unsplash.com/photos/a-man-in-a-white-lab-coat-CZz3Rao7HME',
    }),
  },
  {
    slug: 'radiology',
    name: { en: 'Radiology', te: 'రేడియాలజీ' },
    category: { en: 'Diagnostics', te: 'రోగ నిర్ధారణ' },
    summary: { en: 'Imaging tests that help your doctor see inside the body.', te: 'శరీరం లోపలి భాగాలను చూడటానికి డాక్టర్‌కు సహాయపడే ఇమేజింగ్ పరీక్షలు.' },
    stockPhoto: DEPARTMENT_PHOTOS.radiology,
  },
  {
    slug: 'patient-rooms',
    name: { en: 'Patient Rooms', te: 'రోగుల గదులు' },
    category: { en: 'Inpatient care', te: 'ఇన్‌పేషెంట్ సేవలు' },
    summary: { en: 'Rooms for patients who need to stay in the hospital.', te: 'ఆసుపత్రిలో ఉండవలసిన రోగుల కోసం గదులు.' },
    stockPhoto: photo('rooms', 'Patient room with beds at a hospital in Mumbai', {
      credit: 'Zoshua Colah',
      license: 'Unsplash License',
      licenseUrl: 'https://unsplash.com/license',
      sourceUrl: 'https://unsplash.com/photos/a-hospital-room-with-two-beds-and-a-desk-xj611Vq9ky0',
    }),
  },
  {
    slug: 'pharmacy',
    name: { en: 'Pharmacy', te: 'ఫార్మసీ' },
    category: { en: 'Medicines', te: 'మందులు' },
    summary: { en: 'Collect the medicines your doctor prescribes.', te: 'డాక్టర్ రాసిన మందులు ఇక్కడ తీసుకోవచ్చు.' },
    stockPhoto: photo('pharmacy', 'Pharmacy counter and medicine shelves in Kerala', {
      credit: 'Rathfelder',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Small_pharmacy_in_Kerala.jpg',
    }),
  },
  {
    slug: 'ambulance',
    name: { en: 'Ambulance', te: 'అంబులెన్స్' },
    category: { en: 'Patient transport', te: 'రోగుల రవాణా' },
    summary: { en: 'Transport for patients who need to reach the hospital. In an emergency, call 112.', te: 'ఆసుపత్రికి చేరవలసిన రోగుల కోసం వాహనం. అత్యవసరమైతే 112కు కాల్ చేయండి.' },
    stockPhoto: photo('ambulance', 'Ambulance on its way to hospital in Hyderabad', {
      credit: 'Lalithmalhaar Gudi',
      license: 'Unsplash License',
      licenseUrl: 'https://unsplash.com/license',
      sourceUrl: 'https://unsplash.com/photos/an-ambulance-driving-down-a-street-next-to-tall-buildings-T1C9zpFpky4',
    }),
  },
  {
    slug: 'physiotherapy',
    name: { en: 'Physiotherapy', te: 'ఫిజియోథెరపీ' },
    category: { en: 'Recovery', te: 'కోలుకోవడం' },
    summary: { en: 'Guided exercises to help you regain strength and movement.', te: 'బలం, కదలిక తిరిగి పొందడానికి సహాయపడే వ్యాయామాలు.' },
    stockPhoto: DEPARTMENT_PHOTOS['physiotherapy-rehabilitation'],
  },
];
