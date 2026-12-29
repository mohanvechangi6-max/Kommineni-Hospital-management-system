import { Schema } from 'mongoose';

const altSchema = new Schema({ en: { type: String, required: true }, te: { type: String, required: true } }, { _id: false });

/** Licensed photograph supplied with the website. Never a picture of this hospital. */
export const stockPhotoField = {
  type: new Schema(
    { src: String, srcSmall: String, alt: altSchema, credit: String, license: String, licenseUrl: String, sourceUrl: String },
    { _id: false }
  ),
  default: undefined,
};

/** Details of a photo uploaded by an administrator; the file itself is in ContentPhoto. */
export const photoField = {
  type: new Schema({ version: Number, alt: altSchema, isHospital: Boolean, credit: String }, { _id: false }),
  default: undefined,
};
