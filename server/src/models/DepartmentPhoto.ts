import mongoose, { Schema } from 'mongoose';

/** A photograph uploaded by an administrator, already resized. Kept apart so lists never load it. */
const departmentPhotoSchema = new Schema(
  {
    department: { type: Schema.Types.ObjectId, ref: 'Department', required: true, unique: true },
    large: { type: Buffer, required: true },
    small: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const DepartmentPhoto =
  mongoose.models.DepartmentPhoto || mongoose.model('DepartmentPhoto', departmentPhotoSchema);
