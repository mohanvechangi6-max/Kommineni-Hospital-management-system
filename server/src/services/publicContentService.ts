import { HospitalSettings } from '../models/HospitalSettings.ts';
import { Department } from '../models/Department.ts';
import { Doctor } from '../models/Doctor.ts';
import { DoctorAvailability } from '../models/DoctorAvailability.ts';
import { Facility } from '../models/Facility.ts';
import { HealthPackage } from '../models/HealthPackage.ts';
import { Article } from '../models/Article.ts';
import { GalleryItem } from '../models/GalleryItem.ts';
import { HealthTip, HospitalEvent } from '../models/HospitalEvent.ts';
import { Feedback } from '../models/Feedback.ts';
import { env } from '../config/env.ts';
import { hospitalNow } from '../utils/schedule.ts';
import { escapeRegex, type PaginationMeta } from '../utils/response.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { toPublicPhoto } from './contentPhotoService.ts';
import type { ListQueryInput } from '../validators/publicValidators.ts';

function isProductionRuntime(): boolean {
  return (process.env.NODE_ENV ?? env.NODE_ENV) === 'production';
}

/** Sample records appear only while developing with AUTO_SEED_DEMO=true. */
function showsDemoContent(): boolean {
  return !isProductionRuntime() && env.AUTO_SEED_DEMO;
}

// Staff ids stay out of public responses.
const HIDDEN_FIELDS = '-createdBy -updatedBy -verifiedBy';
const HIDDEN_DOCTOR_FIELDS = `${HIDDEN_FIELDS} -user`;

export function getPublicContentFilter(): Record<string, unknown> {
  if (!showsDemoContent()) {
    return { status: 'published', isDemo: { $ne: true } };
  }
  return { status: 'published' };
}

/** Doctors that staff may manage; samples only while demo content is showing. */
export const manageableDoctors = () => (showsDemoContent() ? {} : { isDemo: { $ne: true } });

/** Published doctors whose department is also switched on. */
export async function getPublicDoctorFilter(): Promise<Record<string, unknown>> {
  const departments = await Department.distinct('_id', getPublicContentFilter());
  return { ...getPublicContentFilter(), department: { $in: departments } };
}

function buildSort(sort: ListQueryInput['sort'], defaultSort: Record<string, 1 | -1>): Record<string, 1 | -1> {
  switch (sort) {
    case 'order_asc':
      return { displayOrder: 1, createdAt: 1 };
    case 'order_desc':
      return { displayOrder: -1, createdAt: -1 };
    case 'newest':
      return { publishedAt: -1, createdAt: -1 };
    case 'oldest':
      return { publishedAt: 1, createdAt: 1 };
    case 'price_asc':
      return { pricePaise: 1, displayOrder: 1 };
    case 'price_desc':
      return { pricePaise: -1, displayOrder: 1 };
    default:
      return defaultSort;
  }
}

export async function getHospitalSettings() {
  const [doc, bookableDoctor] = await Promise.all([
    HospitalSettings.findOne({ key: 'primary' }).select(HIDDEN_FIELDS).lean(),
    DoctorAvailability.distinct('doctor', { 'days.0': { $exists: true }, 'sessions.0': { $exists: true } }).then(
      async (ids) => Doctor.exists({ ...(await getPublicDoctorFilter()), _id: { $in: ids } })
    ),
  ]);
  const baseSettings = doc ?? {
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
    infrastructure: null,
    capabilities: [],
    admissionInfo: null,
    dischargeInfo: null,
    visitingHours: null,
    insuranceInfo: null,
    billingInfo: null,
    patientGuidelines: null,
    ambulancePhone: null,
    emergencyInstructions: [],
    insurers: [],
    whatsappPhone: null,
    virtualTourUrl: null,
    facebookUrl: null,
    instagramUrl: null,
    youtubeUrl: null,
    linkedinUrl: null,
    aboutOverview: {
      en: 'Kommineni Super Speciality Hospital is building a coordinated clinical platform designed for clear communication and documented care pathways.',
      te: 'కొమ్మినేని సూపర్ స్పెషాలిటీ హాస్పిటల్ స్పష్టమైన సమాచారం, క్రమబద్ధమైన వైద్య సేవలు మరియు ఇంగ్లీష్, తెలుగు భాషల్లో సులభమైన అందుబాటుతో రోగులకు సేవలందించేందుకు రూపొందించబడింది.',
    },
    mission: {
      en: 'Deliver evidence-based, transparent specialist care with clear clinical documentation and respectful communication for every patient and family.',
      te: 'ప్రతి రోగి మరియు కుటుంబానికి స్పష్టమైన వైద్య వివరాలు, గౌరవప్రదమైన సంభాషణతో ఆధారిత స్పెషలిస్ట్ వైద్య సేవలను అందించడం.',
    },
    vision: {
      en: 'Operate a dependable multi-speciality medical centre where clinical records, appointments, diagnostics, and follow-up care work seamlessly together.',
      te: 'వైద్య రికార్డులు, అపాయింట్‌మెంట్లు, పరీక్షలు మరియు తదుపరి సంరక్షణ సమన్వయంతో పనిచేసే నమ్మకమైన మల్టీ-స్పెషాలిటీ ఆసుపత్రిగా నిలవడం.',
    },
    careApproach: {
      en: 'Every specialist unit follows verified clinical protocols and structured record keeping so patients understand each step of their care.',
      te: 'ప్రతి విభాగం ధృవీకరించబడిన వైద్య ప్రమాణాలు, క్రమబద్ధమైన రికార్డులు మరియు ద్విభాషా మార్గదర్శకత్వంతో రోగులకు ప్రతి దశను స్పష్టంగా వివరిస్తుంది.',
    },
    isDemo: false,
  };

  return {
    ...baseSettings,
    servicesStatus: {
      onlineBookingOpen: Boolean(bookableDoctor),
      patientPortalOpen: true,
      liveQueueOpen: Boolean(bookableDoctor),
      digitalReportsOpen: false,
      emailConfigured: env.integrations.emailConfigured,
      smsConfigured: env.integrations.smsConfigured,
      paymentsConfigured: env.integrations.paymentsConfigured,
    },
    isProduction: isProductionRuntime(),
  };
}

export async function listDepartments(query: ListQueryInput) {
  const filter: Record<string, unknown> = { ...getPublicContentFilter() };
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'name.en': rx },
      { 'name.te': rx },
      { 'shortDescription.en': rx },
      { 'shortDescription.te': rx },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { displayOrder: 1, createdAt: 1 });

  const [items, total, draftTemplateCount] = await Promise.all([
    Department.find(filter).select(HIDDEN_FIELDS).sort(sort).skip(skip).limit(query.limit).lean(),
    Department.countDocuments(filter),
    Department.countDocuments({ status: 'draft', isDemo: false }),
  ]);

  const pagination: PaginationMeta = {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };

  return { items: items.map((d: any) => toPublicPhoto(d)), pagination, draftTemplateCount };
}

export async function listDoctors(query: ListQueryInput) {
  const filter = await getPublicDoctorFilter();

  if (query.department) {
    const dept = await Department.findOne({
      slug: query.department.toLowerCase(),
      ...getPublicContentFilter(),
    })
      .select('_id')
      .lean<{ _id: unknown }>();
    if (!dept) {
      return {
        items: [],
        pagination: {
          page: query.page,
          limit: query.limit,
          total: 0,
          totalPages: 1,
        },
      };
    }
    filter.department = dept._id;
  }

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'name.en': rx },
      { 'name.te': rx },
      { 'designation.en': rx },
      { 'designation.te': rx },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { displayOrder: 1, createdAt: 1 });

  const [items, total] = await Promise.all([
    Doctor.find(filter).select(HIDDEN_DOCTOR_FIELDS)
      .populate('department', 'slug name code isDemo')
      .sort(sort)
      .skip(skip)
      .limit(query.limit)
      .lean(),
    Doctor.countDocuments(filter),
  ]);
  const schedules = await DoctorAvailability.find({ doctor: { $in: items.map((d: any) => d._id) } })
    .select('doctor days consultationTypes requiresApproval')
    .lean<any[]>();

  return {
    items: items.map((d: any) => {
      const s = schedules.find((x) => String(x.doctor) === String(d._id));
      return {
        ...toPublicPhoto(d, 'doctors'),
        booking: s?.days.length
          ? { consultationTypes: s.consultationTypes, requiresApproval: s.requiresApproval }
          : null,
      };
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listFacilities(query: ListQueryInput) {
  const filter: Record<string, unknown> = { ...getPublicContentFilter() };
  if (query.category) {
    const rx = new RegExp(escapeRegex(query.category), 'i');
    filter.$or = [{ 'category.en': rx }, { 'category.te': rx }];
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'name.en': rx },
      { 'name.te': rx },
      { 'summary.en': rx },
      { 'summary.te': rx },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { displayOrder: 1, createdAt: 1 });

  const [items, total] = await Promise.all([
    Facility.find(filter).select(HIDDEN_FIELDS).sort(sort).skip(skip).limit(query.limit).lean(),
    Facility.countDocuments(filter),
  ]);

  return {
    items: items.map((i: any) => toPublicPhoto(i, 'facilities')),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listHealthPackages(query: ListQueryInput) {
  const filter: Record<string, unknown> = { ...getPublicContentFilter() };
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'name.en': rx },
      { 'name.te': rx },
      { 'summary.en': rx },
      { 'summary.te': rx },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { displayOrder: 1, pricePaise: 1 });

  const [items, total] = await Promise.all([
    HealthPackage.find(filter).select(HIDDEN_FIELDS).sort(sort).skip(skip).limit(query.limit).lean(),
    HealthPackage.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listArticles(query: ListQueryInput) {
  const filter: Record<string, unknown> = { ...getPublicContentFilter() };
  if (query.category) {
    const rx = new RegExp(escapeRegex(query.category), 'i');
    filter.$or = [{ 'category.en': rx }, { 'category.te': rx }];
  }
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [
      { 'title.en': rx },
      { 'title.te': rx },
      { 'excerpt.en': rx },
      { 'excerpt.te': rx },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { publishedAt: -1, createdAt: -1 });

  const [items, total] = await Promise.all([
    Article.find(filter).select(`${HIDDEN_FIELDS} -body`).sort(sort).skip(skip).limit(query.limit).lean(),
    Article.countDocuments(filter),
  ]);

  return {
    items: items.map((i: any) => toPublicPhoto(i, 'articles')),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listTestimonials(query: ListQueryInput) {
  const filter: Record<string, unknown> = {
    moderationStatus: 'approved',
    patientConsentGiven: true,
    ...(showsDemoContent() ? {} : { isDemo: { $ne: true } }),
  };

  const skip = (query.page - 1) * query.limit;
  const sort = buildSort(query.sort, { createdAt: -1 });

  const [items, total] = await Promise.all([
    Feedback.find(filter).select(`${HIDDEN_FIELDS} -appointment`).sort(sort).skip(skip).limit(query.limit).lean(),
    Feedback.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getArticle(slug: string) {
  const article = await Article.findOne({ ...getPublicContentFilter(), slug: slug.toLowerCase() }).select(HIDDEN_FIELDS).lean();
  if (!article) throw new AppError(404, 'NOT_FOUND', 'Article not found.');
  return toPublicPhoto(article, 'articles');
}

/** Entries without a photo have nothing to show, so they stay out until one is uploaded. */
async function listGallery() {
  const items = await GalleryItem.find({ ...getPublicContentFilter(), 'photo.version': { $exists: true } })
    .select(HIDDEN_FIELDS)
    .sort({ displayOrder: 1, createdAt: 1 })
    .limit(60)
    .lean();
  return items.map((i: any) => toPublicPhoto(i, 'gallery'));
}

/** The same tip for everyone all day, then the next one tomorrow. */
async function getTipOfTheDay() {
  const tips = await HealthTip.find(getPublicContentFilter()).select(HIDDEN_FIELDS).sort({ displayOrder: 1, createdAt: 1 }).lean();
  return tips.length ? tips[Math.floor(Date.parse(hospitalNow().date) / 86_400_000) % tips.length] : null;
}

const listEvents = () =>
  HospitalEvent.find({ ...getPublicContentFilter(), date: { $gte: hospitalNow().date } })
    .select(HIDDEN_FIELDS)
    .sort({ date: 1 })
    .limit(30)
    .lean();

export async function getHomepageAggregate() {
  const [
    settings,
    departmentsResult,
    doctorsResult,
    facilitiesResult,
    packagesResult,
    articlesResult,
    testimonialsResult,
    gallery,
    events,
    tip,
  ] = await Promise.all([
    getHospitalSettings(),
    listDepartments({ page: 1, limit: 50 }),
    listDoctors({ page: 1, limit: 50 }),
    listFacilities({ page: 1, limit: 50 }),
    listHealthPackages({ page: 1, limit: 50 }),
    listArticles({ page: 1, limit: 50 }),
    listTestimonials({ page: 1, limit: 6 }),
    listGallery(),
    listEvents(),
    getTipOfTheDay(),
  ]);

  return {
    settings,
    departments: departmentsResult.items,
    draftDepartmentTemplatesCount: departmentsResult.draftTemplateCount,
    doctors: doctorsResult.items,
    facilities: facilitiesResult.items,
    healthPackages: packagesResult.items,
    articles: articlesResult.items,
    testimonials: testimonialsResult.items,
    gallery,
    events,
    tip,
  };
}
