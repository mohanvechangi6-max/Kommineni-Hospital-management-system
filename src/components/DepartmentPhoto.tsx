import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Stethoscope } from 'lucide-react';
import type { DepartmentDto } from '../services/api';
import { pickLocalized } from '../utils/format';

/** 16:9 department photo. If it is missing or fails to load, a drawn panel takes its place. */
export function DepartmentPhoto({
  department,
  sizes,
  eager = false,
  className = '',
}: {
  department: Pick<DepartmentDto, 'photo'>;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  const { t } = useTranslation();
  const [failedSrc, setFailedSrc] = useState('');
  const { photo } = department;

  return (
    <div className="relative aspect-video overflow-hidden bg-[#D6F0EC]">
      {photo && failedSrc !== photo.src ? (
        <>
          <img
            src={photo.src}
            srcSet={`${photo.srcSmall} 640w, ${photo.src} 1280w`}
            sizes={sizes}
            width={1280}
            height={720}
            alt={pickLocalized(photo.alt) ?? ''}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            onError={() => setFailedSrc(photo.src)}
            className={`w-full h-full object-cover ${className}`}
          />
          {!photo.isHospital && (
            <span className="absolute left-3 bottom-3 rounded-sm bg-[#0B3C49]/85 px-2 py-0.5 text-[11px] font-medium text-white">
              {t('departments.illustrative')}
            </span>
          )}
        </>
      ) : (
        <div
          role="img"
          aria-label={t('departments.photoUnavailable')}
          className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#D6F0EC] to-[#D6F0EC] text-[#0B3C49]/45"
        >
          <Stethoscope className="w-14 h-14" strokeWidth={1.25} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
