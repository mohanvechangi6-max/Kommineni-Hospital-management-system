import { Doctor } from '../models/Doctor.ts';
import { User } from '../models/User.ts';
import { ROLES, type Role } from '../config/permissions.ts';
import { AppError } from '../middleware/errorHandler.ts';
import { disconnectUser } from '../realtime.ts';
import { manageableDoctors } from './publicContentService.ts';
import type { Actor } from './appointmentService.ts';

const FIELDS = 'fullName phone role createdAt';

async function withDoctor(user: any) {
  const doctor = user.role === ROLES.DOCTOR ? await Doctor.findOne({ user: user._id }).select('name').lean() : null;
  return { _id: String(user._id), fullName: user.fullName, phone: user.phone, role: user.role, createdAt: user.createdAt, doctor };
}

export async function listStaff() {
  const users = await User.find({ role: { $ne: ROLES.PATIENT } }).select(FIELDS).sort({ fullName: 1 }).lean();
  return Promise.all(users.map(withDoctor));
}

export async function findByPhone(phone: string) {
  const user = await User.findOne({ phone }).select(FIELDS).lean();
  if (!user) throw new AppError(404, 'NOT_FOUND', 'No account uses this number. Ask the person to register first.');
  return withDoctor(user);
}

export async function setRole(actor: Actor, userId: string, role: Role, doctorId?: string) {
  const target = await User.findById(userId).select('role');
  if (!target) throw new AppError(404, 'NOT_FOUND', 'Account not found.');
  // Staff can only manage accounts and roles below their own.
  const protectedRoles: Role[] =
    actor.role === ROLES.SUPER_ADMIN ? [ROLES.SUPER_ADMIN] : [ROLES.SUPER_ADMIN, ROLES.HOSPITAL_ADMIN];
  if (userId === actor.id || protectedRoles.includes(target.role) || protectedRoles.includes(role)) {
    throw new AppError(403, 'FORBIDDEN', 'You cannot change this role.');
  }

  if (role === ROLES.DOCTOR) {
    const profile = await Doctor.findOne({ _id: doctorId, ...manageableDoctors() }).select('user');
    if (!profile) throw new AppError(400, 'VALIDATION_ERROR', 'Please choose the doctor profile for this login.');
    if (profile.user && String(profile.user) !== userId) {
      throw new AppError(409, 'DOCTOR_LINKED', 'Another login is already linked to this doctor. Remove it first.');
    }
  }
  await Doctor.updateMany({ user: userId }, { $unset: { user: 1 } });
  if (role === ROLES.DOCTOR) await Doctor.updateOne({ _id: doctorId }, { user: userId });
  const updated = await User.findByIdAndUpdate(userId, { role }, { returnDocument: 'after' }).select(FIELDS).lean();
  disconnectUser(userId);
  return withDoctor(updated);
}
