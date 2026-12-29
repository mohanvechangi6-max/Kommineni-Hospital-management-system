import { useTranslation } from 'react-i18next';
import type { PhotoDto } from '../services/api';

/** Photographer and licence, which free-licence photos must show. */
export function PhotoCredit({ photo }: { photo: PhotoDto }) {
  const { t } = useTranslation();
  if (!photo.credit) return null;
  return (
    <>
      {t('departments.photoBy')}{' '}
      {photo.sourceUrl ? <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline">{photo.credit}</a> : photo.credit}
      {photo.license && (
        <>
          {', '}
          {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline">{photo.license}</a> : photo.license}
          {`. ${t('departments.photoCropped')}`}
        </>
      )}
    </>
  );
}
