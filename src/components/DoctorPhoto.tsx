import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DoctorDto } from '../services/api';
import { departmentTone } from '../utils/tones';
import { getInitials, pickLocalized } from '../utils/format';

/** The approved portrait, or initials. Stock faces are never used for real doctors. */
export function DoctorPhoto({ doctor, className = '', sizes = '300px' }: { doctor: DoctorDto; className?: string; sizes?: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState('');
  const { photo } = doctor;
  const tone = departmentTone(doctor.department?.slug);
  return (
    <div className={`aspect-[4/5] overflow-hidden ${tone.soft} ${className}`}>
      {photo && failed !== photo.src ? (
        <img
          src={photo.srcSmall}
          srcSet={`${photo.srcSmall} 320w, ${photo.src} 640w`}
          sizes={sizes}
          alt={pickLocalized(photo.alt) ?? t('doctors.photoAlt', { name: doctor.name.en })}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(photo.src)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <span aria-hidden="true" className="w-full h-full flex items-center justify-center">
          <span className={`w-28 h-28 rounded-full flex items-center justify-center text-4xl font-semibold ${tone.solid}`}>{getInitials(doctor.name.en)}</span>
        </span>
      )}
    </div>
  );
}
