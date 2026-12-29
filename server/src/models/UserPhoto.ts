import mongoose, { Schema } from 'mongoose';

/** A person's own profile photo, already resized. Only that person can open it. */
const userPhotoSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const UserPhoto = mongoose.models.UserPhoto || mongoose.model('UserPhoto', userPhotoSchema);
