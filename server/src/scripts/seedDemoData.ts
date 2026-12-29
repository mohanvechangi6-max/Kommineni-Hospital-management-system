import { HospitalSettings } from '../models/HospitalSettings.ts';
import { Department } from '../models/Department.ts';
import { Doctor } from '../models/Doctor.ts';
import { DEPARTMENT_PHOTOS } from '../content/departmentPhotos.ts';
import { DoctorAvailability } from '../models/DoctorAvailability.ts';
import { describeSchedule, hospitalNow } from '../utils/schedule.ts';
import { Facility } from '../models/Facility.ts';
import { HealthPackage } from '../models/HealthPackage.ts';
import { Article } from '../models/Article.ts';
import { HealthTip, HospitalEvent } from '../models/HospitalEvent.ts';
import { Feedback } from '../models/Feedback.ts';

const UNPUBLISHED_DEPARTMENT_TEMPLATES = [
  {
    slug: 'cardiology',
    code: 'CARD',
    name: { en: 'Cardiology', te: 'హృద్రోగ విభాగం (కార్డియాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Cardiology template. Verify clinical services and faculty before publishing.',
      te: 'ప్రచురించబడని కార్డియాలజీ నమూనా. ప్రచురణకు ముందు వైద్య సేవలను ధృవీకరించండి.',
    },
    displayOrder: 101,
  },
  {
    slug: 'neurology',
    code: 'NEUR',
    name: { en: 'Neurology', te: 'నాడీ వ్యవస్థ విభాగం (న్యూరాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Neurology template.',
      te: 'ప్రచురించబడని న్యూరాలజీ నమూనా.',
    },
    displayOrder: 102,
  },
  {
    slug: 'orthopaedics',
    code: 'ORTH',
    name: { en: 'Orthopaedics', te: 'ఎముకలు & కీళ్ల విభాగం (ఆర్థోపెడిక్స్)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Orthopaedics template.',
      te: 'ప్రచురించబడని ఆర్థోపెడిక్స్ నమూనా.',
    },
    displayOrder: 103,
  },
  {
    slug: 'general-medicine',
    code: 'GMED',
    name: { en: 'General Medicine', te: 'జనరల్ మెడిసిన్' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished General Medicine template.',
      te: 'ప్రచురించబడని జనరల్ మెడిసిన్ నమూనా.',
    },
    displayOrder: 104,
  },
  {
    slug: 'general-surgery',
    code: 'GSUR',
    name: { en: 'General Surgery', te: 'జనరల్ సర్జరీ' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished General Surgery template.',
      te: 'ప్రచురించబడని జనరల్ సర్జరీ నమూనా.',
    },
    displayOrder: 105,
  },
  {
    slug: 'gastroenterology',
    code: 'GAST',
    name: { en: 'Gastroenterology', te: 'జీర్ణకోశ విభాగం (గ్యాస్ట్రోఎంటరాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Gastroenterology template.',
      te: 'ప్రచురించబడని గ్యాస్ట్రోఎంటరాలజీ నమూనా.',
    },
    displayOrder: 106,
  },
  {
    slug: 'nephrology',
    code: 'NEPH',
    name: { en: 'Nephrology', te: 'మూత్రపిండాల విభాగం (నెఫ్రాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Nephrology template.',
      te: 'ప్రచురించబడని నెఫ్రాలజీ నమూనా.',
    },
    displayOrder: 107,
  },
  {
    slug: 'urology',
    code: 'UROL',
    name: { en: 'Urology', te: 'యూరాలజీ' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Urology template.',
      te: 'ప్రచురించబడని యూరాలజీ నమూనా.',
    },
    displayOrder: 108,
  },
  {
    slug: 'dermatology',
    code: 'DERM',
    name: { en: 'Dermatology', te: 'చర్మవ్యాధుల విభాగం (డెర్మటాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Dermatology template.',
      te: 'ప్రచురించబడని డెర్మటాలజీ నమూనా.',
    },
    displayOrder: 109,
  },
  {
    slug: 'paediatrics',
    code: 'PAED',
    name: { en: 'Paediatrics', te: 'పిల్లల వైద్య విభాగం (పీడియాట్రిక్స్)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Paediatrics template.',
      te: 'ప్రచురించబడని పీడియాట్రిక్స్ నమూనా.',
    },
    displayOrder: 110,
  },
  {
    slug: 'gynaecology',
    code: 'GYNA',
    name: { en: 'Gynaecology', te: 'స్త్రీల వైద్య విభాగం (గైనకాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Gynaecology template.',
      te: 'ప్రచురించబడని గైనకాలజీ నమూనా.',
    },
    displayOrder: 111,
  },
  {
    slug: 'ent',
    code: 'ENT',
    name: { en: 'ENT', te: 'చెవి, ముక్కు & గొంతు విభాగం (ENT)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished ENT template.',
      te: 'ప్రచురించబడని ENT నమూనా.',
    },
    displayOrder: 112,
  },
  {
    slug: 'pulmonology',
    code: 'PULM',
    name: { en: 'Pulmonology', te: 'శ్వాసకోశ విభాగం (పల్మనాలజీ)' },
    shortDescription: {
      en: 'Template department awaiting hospital verification and clinical scope publication.',
      te: 'ఆసుపత్రి ధృవీకరణ మరియు ప్రచురణ కోసం సిద్ధంగా ఉన్న విభాగం నమూనా.',
    },
    overview: {
      en: 'Unpublished Pulmonology template.',
      te: 'ప్రచురించబడని పల్మనాలజీ నమూనా.',
    },
    displayOrder: 113,
  },
];

const DEMO_PUBLISHED_DEPARTMENTS = [
  {
    slug: 'demo-cardiology',
    code: '01',
    name: { en: 'Demo Cardiology', te: 'డెమో కార్డియాలజీ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating outpatient cardiac consultation and non-invasive assessment structure.',
      te: 'హృద్రోగ అవుట్‌పేషెంట్ సంప్రదింపుల విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'This is a clearly labelled demo department record shown in development until official hospital departments are published by an authorised administrator.',
      te: 'అధికారిక ఆసుపత్రి విభాగాలు ప్రచురించబడే వరకు అభివృద్ధి పరీక్ష కోసం చూపబడే డెమో విభాగం.',
    },
    clinicalFocus: [
      { en: 'Preventive cardiac screening (Demo)', te: 'నివారణ హృదయ పరీక్షలు (డెమో)' },
      { en: 'Hypertension follow-up clinics (Demo)', te: 'రక్తపోటు తదుపరి పర్యవేక్షణ (డెమో)' },
    ],
    displayOrder: 1,
  },
  {
    slug: 'demo-neurology',
    code: '02',
    name: { en: 'Demo Neurology', te: 'డెమో న్యూరాలజీ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating neurological evaluation and follow-up pathway layout.',
      te: 'నాడీ వ్యవస్థ వైద్య మూల్యాంకన విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'Demo Neurology entry for development preview only.',
      te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో న్యూరాలజీ నమోదు.',
    },
    clinicalFocus: [
      { en: 'Headache & migraine evaluation (Demo)', te: 'తలనొప్పి & మైగ్రేన్ పరిశీలన (డెమో)' },
      { en: 'Nerve conduction coordination (Demo)', te: 'నాడీ పరీక్షల సమన్వయం (డెమో)' },
    ],
    displayOrder: 2,
  },
  {
    slug: 'demo-orthopaedics',
    code: '03',
    name: { en: 'Demo Orthopaedics', te: 'డెమో ఆర్థోపెడిక్స్ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating musculoskeletal assessment and rehabilitation planning.',
      te: 'ఎముకలు మరియు కీళ్ల వైద్య విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'Demo Orthopaedics entry for development preview only.',
      te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో ఆర్థోపెడిక్స్ నమోదు.',
    },
    clinicalFocus: [
      { en: 'Joint & mobility clinics (Demo)', te: 'కీళ్ల మరియు కదలిక క్లినిక్ (డెమో)' },
      { en: 'Fracture follow-up care (Demo)', te: 'ఎముక విరుగుదల తదుపరి సంరక్షణ (డెమో)' },
    ],
    displayOrder: 3,
  },
  {
    slug: 'demo-general-medicine',
    code: '04',
    name: { en: 'Demo General Medicine', te: 'డెమో జనరల్ మెడిసిన్ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating primary adult consultation and chronic condition review.',
      te: 'సాధారణ వైద్య సంప్రదింపుల విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'Demo General Medicine entry for development preview only.',
      te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో జనరల్ మెడిసిన్ నమోదు.',
    },
    clinicalFocus: [
      { en: 'Adult preventive care (Demo)', te: 'పెద్దల నివారణ వైద్యం (డెమో)' },
      { en: 'Metabolic & thyroid monitoring (Demo)', te: 'మెటబాలిక్ & థైరాయిడ్ పర్యవేక్షణ (డెమో)' },
    ],
    displayOrder: 4,
  },
  {
    slug: 'demo-paediatrics',
    code: '05',
    name: { en: 'Demo Paediatrics', te: 'డెమో పీడియాట్రిక్స్ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating child growth monitoring and paediatric consultations.',
      te: 'పిల్లల ఆరోగ్య మరియు ఎదుగుదల వైద్య విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'Demo Paediatrics entry for development preview only.',
      te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో పీడియాట్రిక్స్ నమోదు.',
    },
    clinicalFocus: [
      { en: 'Growth & developmental review (Demo)', te: 'ఎదుగుదల పరిశీలన (డెమో)' },
      { en: 'Routine immunisation guidance (Demo)', te: 'టీకాల మార్గదర్శకత్వం (డెమో)' },
    ],
    displayOrder: 5,
  },
  {
    slug: 'demo-pulmonology',
    code: '06',
    name: { en: 'Demo Pulmonology', te: 'డెమో పల్మనాలజీ విభాగం' },
    shortDescription: {
      en: 'Sample department entry illustrating respiratory consultations and pulmonary function testing.',
      te: 'శ్వాసకోశ సంప్రదింపుల విభాగ నమూనా (డెమో కంటెంట్).',
    },
    overview: {
      en: 'Demo Pulmonology entry for development preview only.',
      te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో పల్మనాలజీ నమోదు.',
    },
    clinicalFocus: [
      { en: 'Asthma & airway care plans (Demo)', te: 'ఆస్తమా మరియు శ్వాసకోశ సంరక్షణ (డెమో)' },
      { en: 'Respiratory review clinics (Demo)', te: 'శ్వాసకోశ సమీక్ష క్లినిక్ (డెమో)' },
    ],
    displayOrder: 6,
  },
];

export async function seedDemoData(options?: { forceNodeEnv?: string }) {
  const effectiveEnv = options?.forceNodeEnv ?? process.env.NODE_ENV ?? 'development';
  if (effectiveEnv === 'production') {
    throw new Error(
      'Refusing to run demo seed when NODE_ENV=production. Demo data is strictly forbidden in production.'
    );
  }

  const now = new Date();

  await HospitalSettings.findOneAndUpdate(
    { key: 'primary' },
    {
      $setOnInsert: {
        key: 'primary',
        hospitalName: {
          en: 'Kommineni Super Speciality Hospital',
          te: 'కొమ్మినేని సూపర్ స్పెషాలిటీ హాస్పిటల్',
        },
        address: null,
        receptionPhone: null,
        emergencyPhone: null,
        nationalEmergencyNumber: '112',
        email: null,
        opdHours: null,
        emergencyHours: null,
        mapEmbedUrl: null,
        mapDirectionsUrl: null,
        aboutOverview: {
          en: 'Kommineni Super Speciality Hospital is structured around clear clinical communication, coordinated multi-speciality pathways, and accessible bilingual care in English and Telugu.',
          te: 'కొమ్మినేని సూపర్ స్పెషాలిటీ హాస్పిటల్ స్పష్టమైన వైద్య సమాచారం, సమన్వయంతో కూడిన మల్టీ-స్పెషాలిటీ సేవలు మరియు ఇంగ్లీష్, తెలుగు భాషల్లో సులభమైన వైద్య అందుబాటుపై దృష్టి సారిస్తుంది.',
        },
        mission: {
          en: 'Provide attentive, evidence-based specialist care supported by accurate clinical records and straightforward communication with patients and families.',
          te: 'ఖచ్చితమైన వైద్య రికార్డులు మరియు స్పష్టమైన సంభాషణతో రోగులకు మరియు కుటుంబాలకు ఆధారిత స్పెషలిస్ట్ వైద్య సేవలను అందించడం.',
        },
        vision: {
          en: 'Build a dependable regional referral hospital where outpatient, diagnostic, inpatient, and follow-up services operate with discipline and transparency.',
          te: 'అవుట్‌పేషెంట్, డయాగ్నోస్టిక్, ఇన్‌పేషెంట్ మరియు తదుపరి సేవలు క్రమశిక్షణతో మరియు పారదర్శకతతో పనిచేసే నమ్మకమైన ఆసుపత్రిగా ఎదగడం.',
        },
        careApproach: {
          en: 'We publish verified clinical details only, maintain clear documentation at every visit, and build digital workflows to reduce waiting and confusion.',
          te: 'ధృవీకరించబడిన వైద్య వివరాలను మాత్రమే ప్రచురిస్తూ, ప్రతి సందర్శనలో స్పష్టమైన డాక్యుమెంటేషన్‌తో రోగులకు సులభమైన సేవలను అందిస్తాము.',
        },
        isDemo: false,
      },
    },
    { upsert: true, returnDocument: 'after' }
  );

  // Seed all 13 real specialty templates as unpublished drafts
  for (const tpl of UNPUBLISHED_DEPARTMENT_TEMPLATES) {
    await Department.findOneAndUpdate(
      { slug: tpl.slug },
      {
        $setOnInsert: {
          ...tpl,
          clinicalFocus: [],
          status: 'draft',
          isDemo: false,
          verifiedBy: null,
          verifiedAt: null,
        },
      },
      { upsert: true }
    );
  }

  // Seed demo published departments for non-production UI verification
  const demoDeptIds = new Map<string, unknown>();
  for (const dept of DEMO_PUBLISHED_DEPARTMENTS) {
    const doc = await Department.findOneAndUpdate(
      { slug: dept.slug },
      {
        $set: {
          ...dept,
          // The demo shows the same licensed stock photos as the real departments.
          stockPhoto: DEPARTMENT_PHOTOS[dept.slug.replace('demo-', '')],
          status: 'published',
          isDemo: true,
          verifiedBy: 'Demo Seed Script',
          verifiedAt: now,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    demoDeptIds.set(dept.slug, doc._id);
  }

  const demoDoctors = [
    {
      slug: 'demo-doctor-1',
      name: { en: 'Demo Doctor 1', te: 'డెమో డాక్టర్ 1' },
      departmentSlug: 'demo-cardiology',
      designation: { en: 'Consultant — Demo Cardiology', te: 'కన్సల్టెంట్ — డెమో కార్డియాలజీ' },
      qualifications: ['Demo Qualification A', 'Demo Fellowship'],
      languagesSpoken: ['English', 'Telugu'],
      days: [1, 2, 3, 4, 5, 6],
      bio: {
        en: 'Fictional demo clinician profile used solely to verify directory layout and database queries before hospital faculty records are published.',
        te: 'అధికారిక వైద్యుల వివరాలు ప్రచురించబడే వరకు లేఅవుట్ మరియు డేటాబేస్ పరీక్ష కోసం ఉంచబడిన డెమో ప్రొఫైల్.',
      },
      consultationFeePaise: 50000,
      displayOrder: 1,
    },
    {
      slug: 'demo-doctor-2',
      name: { en: 'Demo Doctor 2', te: 'డెమో డాక్టర్ 2' },
      departmentSlug: 'demo-neurology',
      designation: { en: 'Consultant — Demo Neurology', te: 'కన్సల్టెంట్ — డెమో న్యూరాలజీ' },
      qualifications: ['Demo Qualification B'],
      languagesSpoken: ['English', 'Telugu'],
      days: [1, 3, 5],
      bio: {
        en: 'Fictional demo clinician profile for non-production verification.',
        te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో వైద్య ప్రొఫైల్.',
      },
      consultationFeePaise: 60000,
      displayOrder: 2,
    },
    {
      slug: 'demo-doctor-3',
      name: { en: 'Demo Doctor 3', te: 'డెమో డాక్టర్ 3' },
      departmentSlug: 'demo-orthopaedics',
      designation: { en: 'Consultant — Demo Orthopaedics', te: 'కన్సల్టెంట్ — డెమో ఆర్థోపెడిక్స్' },
      qualifications: ['Demo Qualification C'],
      languagesSpoken: ['English', 'Telugu'],
      days: [2, 3, 4, 5, 6],
      bio: {
        en: 'Fictional demo clinician profile for non-production verification.',
        te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో వైద్య ప్రొఫైల్.',
      },
      consultationFeePaise: 50000,
      displayOrder: 3,
    },
    {
      slug: 'demo-doctor-4',
      name: { en: 'Demo Doctor 4', te: 'డెమో డాక్టర్ 4' },
      departmentSlug: 'demo-general-medicine',
      designation: {
        en: 'Senior Physician — Demo General Medicine',
        te: 'సీనియర్ ఫిజీషియన్ — డెమో జనరల్ మెడిసిన్',
      },
      qualifications: ['Demo Qualification D'],
      languagesSpoken: ['English', 'Telugu'],
      days: [1, 2, 3, 4, 5, 6],
      bio: {
        en: 'Fictional demo clinician profile for non-production verification.',
        te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో వైద్య ప్రొఫైల్.',
      },
      consultationFeePaise: 40000,
      displayOrder: 4,
    },
    {
      slug: 'demo-doctor-5',
      name: { en: 'Demo Doctor 5', te: 'డెమో డాక్టర్ 5' },
      departmentSlug: 'demo-paediatrics',
      designation: { en: 'Consultant — Demo Paediatrics', te: 'కన్సల్టెంట్ — డెమో పీడియాట్రిక్స్' },
      qualifications: ['Demo Qualification E'],
      languagesSpoken: ['English', 'Telugu'],
      days: [1, 2, 3, 4, 5],
      bio: {
        en: 'Fictional demo clinician profile for non-production verification.',
        te: 'అభివృద్ధి పరీక్ష కోసం మాత్రమే ఉన్న డెమో వైద్య ప్రొఫైల్.',
      },
      consultationFeePaise: 45000,
      displayOrder: 5,
    },
  ];

  for (const docItem of demoDoctors) {
    const deptId = demoDeptIds.get(docItem.departmentSlug);
    if (!deptId) continue;
    const sessions = [{ start: '10:00', end: '13:00' }, { start: '17:00', end: '19:00' }];
    const demoDoctor = await Doctor.findOneAndUpdate(
      { slug: docItem.slug },
      {
        $set: {
          slug: docItem.slug,
          name: docItem.name,
          department: deptId,
          designation: docItem.designation,
          qualifications: docItem.qualifications,
          languagesSpoken: docItem.languagesSpoken,
          bio: docItem.bio,
          consultationFeePaise: docItem.consultationFeePaise,
          displayOrder: docItem.displayOrder,
          status: 'published',
          isDemo: true,
          verifiedBy: 'Demo Seed Script',
          verifiedAt: now,
        },
        // Changes made while trying the schedule screens survive a restart.
        $setOnInsert: { consultationSchedule: describeSchedule({ days: docItem.days, sessions }) },
      },
      { upsert: true, returnDocument: 'after' }
    );
    await DoctorAvailability.updateOne(
      { doctor: demoDoctor._id },
      {
        $setOnInsert: {
          days: docItem.days,
          sessions,
          slotMinutes: 15,
          consultationTypes: docItem.displayOrder === 4 ? ['in_person', 'phone'] : ['in_person'],
          requiresApproval: docItem.displayOrder === 2,
        },
      },
      { upsert: true }
    );
  }

  // Also reaches demo databases created before video visits existed.
  const videoDoctor = await Doctor.findOne({ slug: 'demo-doctor-4' }).select('_id').lean<{ _id: unknown }>();
  if (videoDoctor) await DoctorAvailability.updateOne({ doctor: videoDoctor._id }, { $addToSet: { consultationTypes: 'video' } });

  const text = (en: string) => ({ en, te: en });
  const demoMeta = { status: 'published', isDemo: true, verifiedBy: 'Demo Seed Script', verifiedAt: now };
  const demoEvents = [
    { slug: 'demo-heart-camp', name: text('Demo Free Heart Check Camp'), type: 'camp', date: hospitalNow(12).date, isFree: true },
    { slug: 'demo-diabetes-talk', name: text('Demo Diabetes Awareness Talk'), type: 'awareness', date: hospitalNow(20).date, isFree: true },
    { slug: 'demo-vaccination-drive', name: text('Demo Vaccination Drive'), type: 'vaccination', date: hospitalNow(28).date, isFree: false },
  ];
  for (const event of demoEvents) {
    await HospitalEvent.findOneAndUpdate(
      { slug: event.slug },
      { $set: { ...event, ...demoMeta, timing: text('9 am to 1 pm (Demo)'), location: text('Sample location (Demo)'), summary: text('Sample event. Real camps and programmes are added in the hospital admin screens.') } },
      { upsert: true }
    );
  }
  await HealthTip.findOneAndUpdate(
    { slug: 'demo-tip' },
    { $set: { slug: 'demo-tip', ...demoMeta, title: text('Sample health tip'), body: text('A short tip reviewed by a hospital doctor appears here and changes every day.'), reviewedBy: text('Demo reviewer') } },
    { upsert: true }
  );

  const demoFacilities = [
    {
      slug: 'demo-diagnostics-imaging',
      name: {
        en: 'Demo Diagnostic & Imaging Suite',
        te: 'డెమో డయాగ్నోస్టిక్ & ఇమేజింగ్ విభాగం',
      },
      category: { en: 'Diagnostics (Demo)', te: 'డయాగ్నోస్టిక్స్ (డెమో)' },
      summary: {
        en: 'Illustrative showcase entry for diagnostic imaging and sample processing facilities. Replace with verified hospital equipment details and official photos before launch.',
        te: 'డయాగ్నోస్టిక్ మరియు ఇమేజింగ్ సదుపాయాల నమూనా నమోదు. ప్రారంభానికి ముందు అధికారిక ఆసుపత్రి వివరాలతో మార్చండి.',
      },
      highlights: [
        { en: 'Structured test order tracking (Demo)', te: 'పరీక్షల క్రమబద్ధమైన ట్రాకింగ్ (డెమో)' },
        { en: 'Verified clinician review prior to release (Demo)', te: 'విడుదలకు ముందు వైద్య ధృవీకరణ (డెమో)' },
      ],
      imagePath: '/src/assets/images/facility_diagnostics_suite_1798455429617.webp',
      imageIsIllustrative: true,
      displayOrder: 1,
    },
    {
      slug: 'demo-inpatient-recovery',
      name: {
        en: 'Demo Inpatient Recovery Rooms',
        te: 'డెమో ఇన్‌పేషెంట్ రికవరీ గదులు',
      },
      category: { en: 'Inpatient Care (Demo)', te: 'ఇన్‌పేషెంట్ సేవలు (డెమో)' },
      summary: {
        en: 'Illustrative showcase entry for inpatient rooms and ward nursing coordination. Final room categories and official photographs will be published by hospital administration.',
        te: 'ఇన్‌పేషెంట్ గదులు మరియు వార్డ్ నర్సింగ్ సమన్వయ నమూనా నమోదు. అధికారిక ఫోటోలు మరియు వివరాలు త్వరలో ప్రచురించబడతాయి.',
      },
      highlights: [
        { en: 'Dedicated ward nursing stations (Demo)', te: 'ప్రత్యేక వార్డ్ నర్సింగ్ స్టేషన్లు (డెమో)' },
        { en: 'Documented admission and discharge checklists (Demo)', te: 'అడ్మిషన్ మరియు డిశ్చార్జ్ చెక్‌లిస్టులు (డెమో)' },
      ],
      imagePath: '/src/assets/images/facility_inpatient_room_1798455433512.webp',
      imageIsIllustrative: true,
      displayOrder: 2,
    },
    {
      slug: 'demo-surgical-critical-care',
      name: {
        en: 'Demo Surgical & Critical Care Wing',
        te: 'డెమో సర్జికల్ & క్రిటికల్ కేర్ విభాగం',
      },
      category: { en: 'Surgical Infrastructure (Demo)', te: 'సర్జికల్ సదుపాయాలు (డెమో)' },
      summary: {
        en: 'Illustrative showcase entry for surgical preparation and monitored recovery infrastructure. Official theatre specifications will be supplied after verification.',
        te: 'శస్త్రచికిత్స మరియు పర్యవేక్షణ సదుపాయాల నమూనా నమోదు. ధృవీకరణ తర్వాత అధికారిక వివరాలు చేర్చబడతాయి.',
      },
      highlights: [
        { en: 'Scheduled theatre coordination (Demo)', te: 'షెడ్యూల్డ్ థియేటర్ సమన్వయం (డెమో)' },
        { en: 'Sterile corridor architecture (Demo)', te: 'పరిశుభ్రమైన కారిడార్ రూపకల్పన (డెమో)' },
      ],
      imagePath: '/src/assets/images/facility_surgical_wing_1798455432237.webp',
      imageIsIllustrative: true,
      displayOrder: 3,
    },
  ];

  for (const fac of demoFacilities) {
    await Facility.findOneAndUpdate(
      { slug: fac.slug },
      {
        $set: {
          ...fac,
          status: 'published',
          isDemo: true,
          verifiedBy: 'Demo Seed Script',
          verifiedAt: now,
        },
      },
      { upsert: true }
    );
  }

  const demoPackages = [
    {
      slug: 'demo-essential-check',
      concerns: ['general', 'diabetes'],
      minAge: 18,
      maxAge: null,
      name: { en: 'Demo Essential Health Check', te: 'డెమో ప్రాథమిక ఆరోగ్య పరీక్ష ప్యాకేజీ' },
      audience: { en: 'Adults — Baseline Screening (Demo)', te: 'పెద్దలు — ప్రాథమిక పరీక్ష (డెమో)' },
      summary: {
        en: 'Sample preventive screening package illustrating comparison layout and transparent test lists.',
        te: 'నివారణ ఆరోగ్య పరీక్షల పోలిక కోసం ఉంచబడిన డెమో ప్యాకేజీ.',
      },
      pricePaise: 149900,
      fastingRequired: true,
      estimatedDuration: { en: 'Approx. 2 hours (Demo)', te: 'సుమారు 2 గంటలు (డెమో)' },
      includedTests: [
        { en: 'Complete Blood Count (Demo)', te: 'కంప్లీట్ బ్లడ్ కౌంట్ (డెమో)' },
        { en: 'Fasting Blood Glucose (Demo)', te: 'ఫాస్టింగ్ బ్లడ్ గ్లూకోజ్ (డెమో)' },
        { en: 'Lipid Profile (Demo)', te: 'లిపిడ్ ప్రొఫైల్ (డెమో)' },
        { en: 'Physician Review Consultation (Demo)', te: 'వైద్యుల సమీక్ష సంప్రదింపు (డెమో)' },
      ],
      displayOrder: 1,
    },
    {
      slug: 'demo-cardiac-screening',
      concerns: ['heart'],
      minAge: 35,
      maxAge: null,
      name: { en: 'Demo Cardiac Risk Screening', te: 'డెమో హృదయ ఆరోగ్య పరీక్ష ప్యాకేజీ' },
      audience: { en: 'Adults 35+ — Cardiac Focus (Demo)', te: '35+ పెద్దలు — హృదయ పరీక్ష (డెమో)' },
      summary: {
        en: 'Sample cardiac-oriented diagnostic bundle. Official hospital tariff and inclusions will replace this demo record.',
        te: 'హృదయ ఆరోగ్య పరీక్షల నమూనా ప్యాకేజీ. అధికారిక ధరలు త్వరలో ప్రచురించబడతాయి.',
      },
      pricePaise: 299900,
      fastingRequired: true,
      estimatedDuration: { en: 'Approx. 3 hours (Demo)', te: 'సుమారు 3 గంటలు (డెమో)' },
      includedTests: [
        { en: 'Complete Blood Count & HbA1c (Demo)', te: 'బ్లడ్ కౌంట్ & HbA1c (డెమో)' },
        { en: 'Lipid & Renal Profile (Demo)', te: 'లిపిడ్ & మూత్రపిండ పరీక్షలు (డెమో)' },
        { en: 'Resting ECG Evaluation (Demo)', te: 'ఈసీజీ పరీక్ష (డెమో)' },
        { en: 'Cardiac Consultation Review (Demo)', te: 'కార్డియాలజీ సమీక్ష సంప్రదింపు (డెమో)' },
      ],
      displayOrder: 2,
    },
    {
      slug: 'demo-comprehensive-check',
      concerns: ['general', 'heart', 'diabetes', 'liver', 'kidney', 'thyroid'],
      minAge: 40,
      maxAge: null,
      name: { en: 'Demo Comprehensive Preventive Panel', te: 'డెమో సమగ్ర నివారణ ఆరోగ్య ప్యాకేజీ' },
      audience: { en: 'Annual Full Review (Demo)', te: 'వార్షిక సమగ్ర పరీక్ష (డెమో)' },
      summary: {
        en: 'Sample multi-system preventive panel for development testing of side-by-side package comparisons.',
        te: 'వార్షిక సమగ్ర ఆరోగ్య పరీక్షల పోలిక కోసం ఉంచబడిన డెమో ప్యాకేజీ.',
      },
      pricePaise: 449900,
      fastingRequired: true,
      estimatedDuration: { en: 'Approx. 4 hours (Demo)', te: 'సుమారు 4 గంటలు (డెమో)' },
      includedTests: [
        { en: 'CBC, HbA1c & Thyroid Panel (Demo)', te: 'CBC, HbA1c & థైరాయిడ్ పరీక్షలు (డెమో)' },
        { en: 'Liver, Renal & Lipid Profiles (Demo)', te: 'కాలేయ, మూత్రపిండ & లిపిడ్ పరీక్షలు (డెమో)' },
        { en: 'ECG & Chest Screening (Demo)', te: 'ఈసీజీ & ఛాతీ పరీక్ష (డెమో)' },
        { en: 'Detailed Specialist Review (Demo)', te: 'వివరమైన స్పెషలిస్ట్ సమీక్ష (డెమో)' },
      ],
      displayOrder: 3,
    },
  ];

  for (const pkg of demoPackages) {
    await HealthPackage.findOneAndUpdate(
      { slug: pkg.slug },
      {
        $set: {
          ...pkg,
          status: 'published',
          isDemo: true,
          verifiedBy: 'Demo Seed Script',
          verifiedAt: now,
        },
      },
      { upsert: true }
    );
  }

  const demoArticles = [
    {
      slug: 'demo-preparing-for-fasting-blood-tests',
      title: {
        en: 'Demo Guide: Preparing for a Fasting Blood Test',
        te: 'డెమో మార్గదర్శి: ఉపవాస రక్త పరీక్షకు ఎలా సిద్ధం కావాలి',
      },
      excerpt: {
        en: 'Sample patient-education summary explaining fasting windows, plain water hydration, and bringing a list of regular medicines. Marked for clinical review before publication.',
        te: 'ఉపవాస రక్త పరీక్షకు ముందు తీసుకోవాల్సిన జాగ్రత్తలను వివరించే నమూనా ఆరోగ్య వ్యాసం (వైద్య సమీక్షకు లోబడి).',
      },
      category: { en: 'Diagnostics Guide (Demo)', te: 'పరీక్షల మార్గదర్శి (డెమో)' },
      authorLabel: { en: 'Demo Clinical Editorial Team', te: 'డెమో క్లినికల్ ఎడిటోరియల్ బృందం' },
      readingMinutes: 3,
      publishedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    },
    {
      slug: 'demo-what-to-bring-to-specialist-visit',
      title: {
        en: 'Demo Checklist: What to Bring to a Specialist Consultation',
        te: 'డెమో చెక్‌లిస్ట్: స్పెషలిస్ట్ సంప్రదింపుకు ఏమి తీసుకురావాలి',
      },
      excerpt: {
        en: 'Sample checklist covering previous discharge summaries, current prescriptions, allergy notes, and recent laboratory reports.',
        te: 'మునుపటి రిపోర్టులు, ప్రస్తుత మందుల వివరాలు మరియు అలర్జీ సమాచారం తీసుకురావడంపై నమూనా మార్గదర్శి.',
      },
      category: { en: 'Patient Preparation (Demo)', te: 'రోగుల సన్నద్ధత (డెమో)' },
      authorLabel: { en: 'Demo Clinical Editorial Team', te: 'డెమో క్లినికల్ ఎడిటోరియల్ బృందం' },
      readingMinutes: 4,
      publishedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
    },
    {
      slug: 'demo-when-to-call-112-emergency',
      title: {
        en: 'Demo Advisory: Recognising Urgent Warning Signs & Calling 112',
        te: 'డెమో సూచన: అత్యవసర లక్షణాలను గుర్తించడం & 112 కు కాల్ చేయడం',
      },
      excerpt: {
        en: 'Sample educational note reminding families that online contact forms never replace immediate emergency telephone assistance via India’s national emergency number 112.',
        te: 'అత్యవసర పరిస్థితుల్లో ఆన్‌లైన్ ఫారమ్‌లకు బదులుగా వెంటనే జాతీయ అత్యవసర నంబర్ 112 కు కాల్ చేయాల్సిన అవసరాన్ని వివరించే నమూనా వ్యాసం.',
      },
      category: { en: 'Emergency Awareness (Demo)', te: 'అత్యవసర అవగాహన (డెమో)' },
      authorLabel: { en: 'Demo Clinical Editorial Team', te: 'డెమో క్లినికల్ ఎడిటోరియల్ బృందం' },
      readingMinutes: 3,
      publishedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    },
  ];

  for (const art of demoArticles) {
    await Article.findOneAndUpdate(
      { slug: art.slug },
      {
        $set: {
          ...art,
          body: { en: 'Sample article text. The real article, reviewed by a doctor, is written in the hospital admin screens.', te: 'నమూనా వ్యాసం.' },
          status: 'published',
          isDemo: true,
          verifiedBy: 'Demo Seed Script',
          verifiedAt: now,
        },
      },
      { upsert: true }
    );
  }

  const existingDemoFeedbackCount = await Feedback.countDocuments({ isDemo: true });
  if (existingDemoFeedbackCount === 0) {
    await Feedback.insertMany([
      {
        patientDisplayName: { en: 'Demo Patient 1', te: 'డెమో రోగి 1' },
        departmentLabel: { en: 'Demo General Medicine', te: 'డెమో జనరల్ మెడిసిన్' },
        quote: {
          en: 'Sample moderated testimonial placeholder. Real patient reviews will appear here only after explicit patient consent and administrative moderation.',
          te: 'ఇది నమూనా డెమో అభిప్రాయం మాత్రమే. అసలు రోగుల అభిప్రాయాలు వారి స్పష్టమైన అనుమతి మరియు సమీక్ష తర్వాతే ఇక్కడ కనిపిస్తాయి.',
        },
        patientConsentGiven: true,
        moderationStatus: 'approved',
        isDemo: true,
        verifiedBy: 'Demo Seed Script',
        verifiedAt: now,
      },
      {
        patientDisplayName: { en: 'Demo Patient 2', te: 'డెమో రోగి 2' },
        departmentLabel: { en: 'Demo Diagnostics Suite', te: 'డెమో డయాగ్నోస్టిక్స్ విభాగం' },
        quote: {
          en: 'Sample moderated testimonial placeholder demonstrating how patient feedback looks in development mode.',
          te: 'అభివృద్ధి దశలో ద్విభాషా రోగుల అభిప్రాయాల ప్రదర్శనను పరీక్షించేందుకు ఉంచబడిన డెమో నమోదు.',
        },
        patientConsentGiven: true,
        moderationStatus: 'approved',
        isDemo: true,
        verifiedBy: 'Demo Seed Script',
        verifiedAt: now,
      },
    ]);
  }
}
