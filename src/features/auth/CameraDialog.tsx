import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, X } from 'lucide-react';

const BUTTON = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-md text-sm font-semibold transition-colors cursor-pointer';
const PRIMARY = `${BUTTON} bg-[#0F766E] hover:bg-[#0B5F59] text-white disabled:opacity-60`;
const OUTLINE = `${BUTTON} border border-[#0B3C49]/25 text-[#0B3C49] hover:bg-page`;

/** Takes a square photo with the device camera. The camera is on only while this is shown. */
export function CameraDialog({ onPhoto, onClose }: { onPhoto: (file: File) => void; onClose: () => void }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<'blocked' | 'unavailable' | null>(null);
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
    let stream: MediaStream | null = null;
    let closed = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    void (async () => {
      try {
        // Browsers offer the camera only on https pages and on localhost.
        if (!navigator.mediaDevices) return setProblem('unavailable');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 } } });
        if (closed || !video.current) return stop();
        video.current.srcObject = stream;
        await video.current.play();
      } catch (err) {
        if (!closed) setProblem((err as Error).name === 'NotAllowedError' ? 'blocked' : 'unavailable');
      }
    })();
    return () => {
      closed = true;
      stop();
    };
  }, []);

  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

  const capture = () => {
    const source = video.current!;
    const size = Math.min(source.videoWidth, source.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.getContext('2d')!.drawImage(source, (source.videoWidth - size) / 2, (source.videoHeight - size) / 2, size, size, 0, 0, size, size);
    canvas.toBlob((blob) => {
      if (blob) setShot({ file: new File([blob], 'photo.jpg', { type: 'image/jpeg' }), url: URL.createObjectURL(blob) });
    }, 'image/jpeg', 0.92);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="camera-title"
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-lg bg-white p-0 text-[#0B3C49] shadow-xl backdrop:bg-[#0B3C49]/70"
    >
      <div className="p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="camera-title" className="text-lg font-semibold">{t('auth.photo.cameraTitle')}</h2>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t('call.close')} className="-mr-2 w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-md text-[#45606A] hover:bg-page cursor-pointer">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {problem ? (
          <p role="alert" className="rounded-lg bg-[#FEF2F2] p-4 text-sm leading-relaxed text-[#B42318]">{t(`auth.photo.${problem}`)}</p>
        ) : (
          <>
            <div className="relative aspect-square rounded-lg overflow-hidden bg-[#06333A]">
              {/* Mirrored, as people expect from a front camera. The saved photo is not. */}
              <video ref={video} playsInline muted onPlaying={() => setReady(true)} aria-label={t('auth.photo.cameraView')} className="w-full h-full object-cover -scale-x-100" />
              {shot && <img src={shot.url} alt={t('auth.photo.shotAlt')} className="absolute inset-0 w-full h-full object-cover" />}
              {!ready && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">{t('auth.photo.starting')}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {shot ? (
                <>
                  <button type="button" onClick={() => setShot(null)} className={OUTLINE}>{t('auth.photo.retake')}</button>
                  <button
                    type="button"
                    onClick={() => {
                      onPhoto(shot.file);
                      dialog.current?.close();
                    }}
                    className={PRIMARY}
                  >
                    {t('auth.photo.use')}
                  </button>
                </>
              ) : (
                <button type="button" disabled={!ready} onClick={capture} className={`${PRIMARY} col-span-2`}>
                  <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {t('auth.photo.capture')}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
