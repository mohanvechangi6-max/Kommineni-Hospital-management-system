import type { Model } from 'mongoose';
import sharp from 'sharp';
import { Article } from '../models/Article.ts';
import { ContentPhoto } from '../models/ContentPhoto.ts';
import { Department } from '../models/Department.ts';
import { DepartmentPhoto } from '../models/DepartmentPhoto.ts';
import { Doctor } from '../models/Doctor.ts';
import { Facility } from '../models/Facility.ts';
import { GalleryItem } from '../models/GalleryItem.ts';
import { AppError } from '../middleware/errorHandler.ts';
import type { PhotoDetails } from '../validators/adminValidators.ts';
import { getPublicContentFilter, getPublicDoctorFilter } from './publicContentService.ts';

interface PhotoKind {
  owner: Model<any>;
  files: Model<any>;
  /** Field in the file collection that points to the owner. */
  key: string;
  /** Height divided by width: doctors get portraits, everything else 16:9. */
  ratio: number;
  minWidth: number;
}
const landscape = { files: ContentPhoto, key: 'item', ratio: 9 / 16, minWidth: 800 };
const KINDS = {
  departments: { ...landscape, owner: Department, files: DepartmentPhoto, key: 'department' },
  doctors: { ...landscape, owner: Doctor, ratio: 5 / 4, minWidth: 400 },
  facilities: { ...landscape, owner: Facility },
  gallery: { ...landscape, owner: GalleryItem },
  articles: { ...landscape, owner: Article },
} satisfies Record<string, PhotoKind>;
export type PhotoKindName = keyof typeof KINDS;
export const PHOTO_KINDS = Object.keys(KINDS) as PhotoKindName[];

const editable = (id: string) => ({ _id: id, isDemo: { $ne: true } });
const notFound = () => new AppError(404, 'NOT_FOUND', 'Record not found.');

/** Shape sent to the website: an uploaded photo wins over a supplied picture. */
export function toPublicPhoto(item: any, kind: PhotoKindName = 'departments') {
  const { photo, stockPhoto, imagePath, ...rest } = item;
  const base = `/api/v1/public/${kind}/${item._id}/photo?v=${photo?.version}`;
  const supplied = { credit: null, license: null, licenseUrl: null, sourceUrl: null };
  return {
    ...rest,
    photo: photo?.version
      ? { ...supplied, src: `${base}&size=large`, srcSmall: `${base}&size=small`, alt: photo.alt, isHospital: photo.isHospital, credit: photo.credit || null }
      : stockPhoto?.src
        ? { ...stockPhoto, isHospital: false }
        : imagePath
          ? { ...supplied, src: imagePath, srcSmall: imagePath, alt: item.name, isHospital: !item.imageIsIllustrative }
          : null,
  };
}

async function resize(input: Buffer, width: number, ratio: number): Promise<Buffer> {
  // Re-encoding also removes camera data such as the GPS position.
  return sharp(input, { limitInputPixels: 50_000_000 })
    .rotate()
    .resize(width, Math.round(width * ratio), { fit: 'cover', position: 'attention' })
    .webp({ quality: 78 })
    .toBuffer();
}

export async function savePhoto(kind: PhotoKindName, id: string, data: unknown, details: PhotoDetails, staffId: string) {
  const { owner, files, key, ratio, minWidth }: PhotoKind = KINDS[kind];
  const minHeight = Math.round(minWidth * ratio);
  const invalid = new AppError(400, 'INVALID_FILE', `Please choose a JPG, PNG or WebP photo, at least ${minWidth} × ${minHeight} pixels.`);
  if (!Buffer.isBuffer(data) || data.length === 0) throw invalid;
  if (!(await owner.exists(editable(id)))) throw notFound();

  let large: Buffer;
  let small: Buffer;
  try {
    const meta = await sharp(data).metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '') || (meta.width ?? 0) < minWidth || (meta.height ?? 0) < minHeight) throw invalid;
    [large, small] = await Promise.all([resize(data, minWidth * 1.6, ratio), resize(data, minWidth * 0.8, ratio)]);
  } catch {
    throw invalid;
  }
  await files.findOneAndUpdate({ [key]: id }, { large, small }, { upsert: true });
  const updated = await owner.findOneAndUpdate(
    editable(id),
    { photo: { ...details, version: Date.now() }, updatedBy: staffId },
    { returnDocument: 'after', runValidators: true }
  ).lean();
  return toPublicPhoto(updated, kind);
}

/** Goes back to the supplied picture, if there is one. */
export async function removePhoto(kind: PhotoKindName, id: string, staffId: string) {
  const { owner, files, key }: PhotoKind = KINDS[kind];
  const updated = await owner.findOneAndUpdate(
    editable(id),
    { $unset: { photo: 1 }, $set: { updatedBy: staffId } },
    { returnDocument: 'after' }
  ).lean();
  if (!updated) throw notFound();
  await files.deleteOne({ [key]: id });
  return toPublicPhoto(updated, kind);
}

export async function readPhoto(kind: PhotoKindName, id: string, size: 'large' | 'small', includeHidden: boolean): Promise<Buffer> {
  const { owner, files, key }: PhotoKind = KINDS[kind];
  const filter = kind === 'doctors' ? await getPublicDoctorFilter() : getPublicContentFilter();
  const visible = includeHidden || (await owner.exists({ ...filter, _id: id }));
  const photo = visible ? await files.findOne({ [key]: id }).select(size) : null;
  if (!photo) throw new AppError(404, 'NOT_FOUND', 'Photo not found.');
  return photo[size];
}
