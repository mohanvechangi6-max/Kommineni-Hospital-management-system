import mongoose, { Schema } from 'mongoose';

/** Uploaded photograph of a doctor, facility, gallery entry or article, already resized. */
const contentPhotoSchema = new Schema(
  {
    item: { type: Schema.Types.ObjectId, required: true, unique: true },
    large: { type: Buffer, required: true },
    small: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export const ContentPhoto = mongoose.models.ContentPhoto || mongoose.model('ContentPhoto', contentPhotoSchema);
