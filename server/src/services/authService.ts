import crypto from 'crypto';
import { User, type UserDoc } from '../models/User.ts';
import { Session } from '../models/Session.ts';
import { PERMISSIONS, roleManagesHospitalWide } from '../config/permissions.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { hashPassword, verifyPassword } from '../utils/password.ts';
import {
  normalizePhone,
  type LoginInput,
  type RegisterInput,
} from '../validators/authValidators.ts';

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Verified against when no account matches, so response time does not reveal which accounts exist.
const dummyHash = hashPassword(crypto.randomBytes(16).toString('hex'));

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toPublicUser(user: UserDoc) {
  return {
    id: String(user._id),
    fullName: user.fullName,
    phone: user.phone,
    email: user.email ?? null,
    role: user.role,
    // Which admin screens to show; the server still checks every request.
    adminAreas: {
      desk: roleManagesHospitalWide(user.role, PERMISSIONS.APPOINTMENTS_MANAGE),
      content: roleManagesHospitalWide(user.role, PERMISSIONS.CONTENT_PUBLISH),
      staff: roleManagesHospitalWide(user.role, PERMISSIONS.STAFF_MANAGE),
      settings: roleManagesHospitalWide(user.role, PERMISSIONS.SETTINGS_MANAGE),
    },
    photoUrl: user.photoVersion ? `/api/v1/me/photo?v=${user.photoVersion}` : null,
    createdAt: user.createdAt,
  };
}

async function createSession(userId: UserDoc['_id']): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  await Session.create({
    tokenHash: hashToken(token),
    user: userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
}

function duplicateAccountError(field: 'phone' | 'email') {
  const message =
    field === 'phone'
      ? 'An account with this mobile number already exists.'
      : 'An account with this email already exists.';
  return new AppError(409, field === 'phone' ? 'PHONE_TAKEN' : 'EMAIL_TAKEN', message, {
    [field]: message,
  });
}

export async function registerPatient(input: RegisterInput) {
  // Unique indexes must exist before the first insert; they are what prevents duplicates.
  await User.init();
  const passwordHash = await hashPassword(input.password);

  let user: UserDoc;
  try {
    // The role is never read from the request: self-registration only creates patients.
    user = await User.create({
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      passwordHash,
      preferredLanguage: input.preferredLanguage,
      consentAcknowledgedAt: new Date(),
      lastLoginAt: new Date(),
    });
  } catch (err) {
    const dup = err as { code?: number; keyPattern?: Record<string, unknown> };
    if (dup.code === 11000) {
      throw duplicateAccountError(dup.keyPattern?.email ? 'email' : 'phone');
    }
    throw err;
  }

  return { user: toPublicUser(user), token: await createSession(user._id) };
}

export async function login(input: LoginInput) {
  const query = input.identifier.includes('@')
    ? { email: input.identifier.toLowerCase() }
    : { phone: normalizePhone(input.identifier) };

  const user = (await User.findOne(query).select('+passwordHash')) as UserDoc | null;
  const passwordOk = await verifyPassword(input.password, user?.passwordHash ?? (await dummyHash));

  if (!user || !passwordOk) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'The mobile number/email or password is incorrect.'
    );
  }
  if (user.status !== 'active') {
    throw new AppError(403, 'ACCOUNT_DISABLED', 'This account is disabled.');
  }

  await User.updateOne({ _id: user._id }, { lastLoginAt: new Date() });
  return { user: toPublicUser(user), token: await createSession(user._id) };
}

export async function getSessionUser(token: string | null) {
  if (!token) return null;
  const session = await Session.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  }).lean<{ user: UserDoc['_id'] }>();
  if (!session) return null;

  const user = await User.findOne({ _id: session.user, status: 'active' }).lean<UserDoc>();
  return user ? toPublicUser(user) : null;
}

/** Returns the id of the signed-out user, if the session existed. */
export async function endSession(token: string | null): Promise<string | null> {
  if (!token) return null;
  const session = await Session.findOneAndDelete({ tokenHash: hashToken(token) }).lean<{ user: UserDoc['_id'] }>();
  return session ? String(session.user) : null;
}
