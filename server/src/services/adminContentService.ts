import crypto from 'crypto';
import type { Model } from 'mongoose';
import { Article } from '../models/Article.ts';
import { ContactMessage } from '../models/ContactMessage.ts';
import { Department } from '../models/Department.ts';
import { Doctor } from '../models/Doctor.ts';
import { Facility } from '../models/Facility.ts';
import { Feedback } from '../models/Feedback.ts';
import { GalleryItem } from '../models/GalleryItem.ts';
import { HealthPackage } from '../models/HealthPackage.ts';
import { HealthTip, HospitalEvent } from '../models/HospitalEvent.ts';
import { HospitalSettings } from '../models/HospitalSettings.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { describeSchedule } from '../utils/schedule.ts';
import type { ContentKind } from '../validators/adminValidators.ts';
import { PHOTO_KINDS, toPublicPhoto, type PhotoKindName } from './contentPhotoService.ts';
import { getHospitalSettings } from './publicContentService.ts';

const MODELS: Record<ContentKind, Model<any>> = {
  departments: Department,
  doctors: Doctor,
  packages: HealthPackage,
  facilities: Facility,
  gallery: GalleryItem,
  articles: Article,
  events: HospitalEvent,
  tips: HealthTip,
  testimonials: Feedback,
};

type ContentInput = Record<string, any> & { status: string };

export async function listContent(kind: ContentKind) {
  const items = await MODELS[kind]
    .find({ isDemo: { $ne: true } })
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean();
  // Testimonials keep a moderation status; staff screens use the same draft/published words everywhere.
  if (kind === 'testimonials') {
    return items.map((t: any) => ({ ...t, status: t.moderationStatus === 'approved' && t.patientConsentGiven ? 'published' : 'draft' }));
  }
  return PHOTO_KINDS.includes(kind as PhotoKindName) ? items.map((i: any) => toPublicPhoto(i, kind as PhotoKindName)) : items;
}

/** Switches a department on or off without opening the full form. */
export async function setDepartmentStatus(id: string, status: 'draft' | 'published', staffId: string) {
  const current = await Department.findOne({ _id: id, isDemo: { $ne: true } });
  if (!current) throw new AppError(404, 'NOT_FOUND', 'Department not found.');
  if (status === 'published' && current.shortDescription.en.startsWith('Template department')) {
    throw new AppError(409, 'NOT_READY', 'Please write the description first, then switch it on.');
  }
  const published = status === 'published';
  current.set({
    status,
    updatedBy: staffId,
    verifiedBy: published ? staffId : null,
    verifiedAt: published ? new Date() : null,
  });
  await current.save();
  return { _id: id, status };
}

export async function saveContent(kind: ContentKind, id: string | null, input: ContentInput, staffId: string) {
  const model = MODELS[kind];
  const published = input.status === 'published';
  const data: Record<string, unknown> = {
    ...input,
    updatedBy: staffId,
    verifiedBy: published ? staffId : null,
    verifiedAt: published ? new Date() : null,
  };

  if (kind === 'doctors') {
    const department = await Department.findOne({ _id: input.department, isDemo: { $ne: true } }).lean();
    if (!department) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please choose a department.', {
        department: 'Please choose a department.',
      });
    }
    if (!id) data.consultationSchedule = describeSchedule({ days: [], sessions: [] });
    data.bio = input.bio ?? input.designation;
  }

  if (kind === 'testimonials') {
    data.moderationStatus = published ? 'approved' : 'pending';
  }

  if (id) {
    // Demo records are never editable, so sample data cannot be published by mistake.
    const updated = await model.findOneAndUpdate({ _id: id, isDemo: { $ne: true } }, data, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!updated) throw new AppError(404, 'NOT_FOUND', 'Record not found.');
    return updated;
  }

  if (kind === 'testimonials') return model.create(data);
  const base = (input.name ?? input.title).en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || kind;
  const slug = (await model.exists({ slug: base })) ? `${base}-${crypto.randomBytes(3).toString('hex')}` : base;
  if (kind === 'departments') data.code = base.replace(/-/g, '').slice(0, 4).toUpperCase();
  return model.create({ ...data, slug, imageIsIllustrative: false, createdBy: staffId });
}

export async function saveSettings(input: Record<string, unknown>, staffId: string) {
  const { hospitalName, mission, vision, careApproach } = await getHospitalSettings();
  // Fields left out of the request keep their saved value.
  const changes = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
  const defaults = Object.fromEntries(
    Object.entries({ hospitalName, mission, vision, careApproach }).filter(([key]) => !(key in changes))
  );
  await HospitalSettings.findOneAndUpdate(
    { key: 'primary' },
    { $set: { ...changes, updatedBy: staffId }, $setOnInsert: defaults },
    { upsert: true, runValidators: true }
  );
  return getHospitalSettings();
}

export function listEnquiries() {
  return ContactMessage.find().select('-submittedIpHash -requestId').sort({ createdAt: -1 }).limit(200).lean();
}

export async function setEnquiryStatus(id: string, status: string) {
  const updated = await ContactMessage.findByIdAndUpdate(id, { status }, { returnDocument: 'after' }).select(
    '-submittedIpHash -requestId'
  );
  if (!updated) throw new AppError(404, 'NOT_FOUND', 'Enquiry not found.');
  return updated;
}
