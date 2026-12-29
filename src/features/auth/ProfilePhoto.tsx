import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Camera, ImageUp, UserRound } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { ApiClientError, PROFILE_PHOTO_TYPES, type AuthUserDto } from '../../services/api';
import { AuthAlert } from './AuthCard';
import { CameraDialog } from './CameraDialog';

const BUTTON = 'inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-md border text-sm font-medium transition-colors cursor-pointer';

export function ProfilePhoto({ user }: { user: AuthUserDto }) {
  const { t } = useTranslation();
  const { savePhoto, removePhoto } = useAuth();
  const [cameraOpen, setCameraOpen] = useState(false);
  const { state } = useLocation();
  const navigate = useNavigate();
  // The camera button in the header leads here. The request is cleared so a reload does not repeat it.
  useEffect(() => {
    if (!state?.camera) return;
    setCameraOpen(true);
    navigate('/account', { replace: true });
  }, [state, navigate]);
  const busy = savePhoto.isPending || removePhoto.isPending;
  const error = savePhoto.error ?? removePhoto.error;
  const message = !error
    ? null
    : error instanceof ApiClientError && error.code === 'INVALID_FILE'
      ? t('auth.photo.invalid')
      : t('auth.errors.generic');

  const save = (file: File) => {
    removePhoto.reset();
    savePhoto.mutate(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-5">
        <div className={`w-24 h-24 shrink-0 rounded-full overflow-hidden border-2 border-[#8CE3DA] bg-[#D6F0EC] text-[#0F766E] flex items-center justify-center ${busy ? 'opacity-60' : ''}`}>
          {user.photoUrl ? (
            <img src={user.photoUrl} alt={t('auth.photo.alt')} width={96} height={96} className="w-full h-full object-cover" />
          ) : (
            <UserRound className="w-11 h-11" strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <label className={`${BUTTON} border-[#0F766E] text-[#0F766E] hover:bg-page has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0F766E] ${busy ? 'pointer-events-none opacity-60' : ''}`}>
              <ImageUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t(savePhoto.isPending ? 'auth.photo.saving' : user.photoUrl ? 'auth.photo.change' : 'auth.photo.add')}
              <input
                type="file"
                accept={PROFILE_PHOTO_TYPES.join(',')}
                disabled={busy}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  // Lets the same file be chosen again after an error.
                  e.target.value = '';
                  if (file) save(file);
                }}
              />
            </label>
            <button type="button" disabled={busy} onClick={() => setCameraOpen(true)} className={`${BUTTON} border-[#0F766E] text-[#0F766E] hover:bg-page disabled:opacity-60`}>
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t('auth.photo.take')}
            </button>
            {user.photoUrl && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  savePhoto.reset();
                  removePhoto.mutate();
                }}
                className={`${BUTTON} border-[#0B3C49]/25 text-[#0B3C49] hover:bg-page disabled:opacity-60`}
              >
                {t('auth.photo.remove')}
              </button>
            )}
          </div>
          <p className="text-xs text-[#45606A]">{t('auth.photo.hint')}</p>
        </div>
      </div>
      <AuthAlert message={message} />
      {cameraOpen && <CameraDialog onPhoto={save} onClose={() => setCameraOpen(false)} />}
    </div>
  );
}
