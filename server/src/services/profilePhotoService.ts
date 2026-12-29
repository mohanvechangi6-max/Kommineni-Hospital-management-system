import sharp from 'sharp';
import { AppError } from '../middleware/errorHandler.ts';
import { User, type UserDoc } from '../models/User.ts';
import { UserPhoto } from '../models/UserPhoto.ts';
import { toPublicUser } from './authService.ts';

const SIZE = 400;
const MIN_SIZE = 200;

async function setVersion(userId: string, photoVersion: number | null) {
  const user = await User.findByIdAndUpdate(userId, { photoVersion }, { returnDocument: 'after' }).lean<UserDoc>();
  if (!user) throw new AppError(404, 'NOT_FOUND', 'Record not found.');
  return { user: toPublicUser(user) };
}

export async function saveProfilePhoto(userId: string, input: unknown) {
  const invalid = new AppError(400, 'INVALID_FILE', `Please choose a JPG, PNG or WebP photo, at least ${MIN_SIZE} × ${MIN_SIZE} pixels.`);
  if (!Buffer.isBuffer(input) || input.length === 0) throw invalid;
  let data: Buffer;
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    const meta = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(meta.format ?? '') || Math.min(meta.width ?? 0, meta.height ?? 0) < MIN_SIZE) throw invalid;
    // Re-encoding also removes camera data such as the GPS position.
    data = await image.rotate().resize(SIZE, SIZE, { fit: 'cover', position: 'attention' }).webp({ quality: 80 }).toBuffer();
  } catch {
    throw invalid;
  }
  await UserPhoto.findOneAndUpdate({ user: userId }, { data }, { upsert: true });
  return setVersion(userId, Date.now());
}

export async function removeProfilePhoto(userId: string) {
  await UserPhoto.deleteOne({ user: userId });
  return setVersion(userId, null);
}

export async function readProfilePhoto(userId: string): Promise<Buffer> {
  const photo = await UserPhoto.findOne({ user: userId });
  if (!photo) throw new AppError(404, 'NOT_FOUND', 'Photo not found.');
  return photo.data;
}
