import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../components/Toast';
import { apiFetch, type PhotoDto } from '../../services/api';
import { BUTTON, BUTTON_ALT, SaveError } from './ContentEditor';

const INPUT = 'w-full min-h-[42px] px-3 py-2 rounded-md border border-[#B3CECB] bg-white text-[15px] text-[#0B3C49]';
const isUpload = (photo: PhotoDto | null) => Boolean(photo?.src.startsWith('/api/'));

/** The public address hides photos of unpublished records, so staff use their own. */
function forStaff(kind: string, id: string, photo: PhotoDto | null): PhotoDto | null {
  if (!photo || !isUpload(photo)) return photo;
  const src = `/api/v1/admin/${kind}/${id}/photo?${photo.src.split('?')[1]}`;
  return { ...photo, src, srcSmall: src };
}

export function PhotoEditor({ kind, id, initial }: { kind: string; id: string; initial: PhotoDto | null }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [photo, setPhoto] = useState(initial);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [form, setForm] = useState({ altEn: '', credit: '', isHospital: 'true', permission: false });
  const url = `/api/v1/admin/${kind}/${id}/photo`;
  const portrait = kind === 'doctors';
  const shown = preview || forStaff(kind, id, photo)?.src;

  useEffect(() => {
    if (!file) return setPreview('');
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const onSuccess = (message: string) => (saved: { photo: PhotoDto | null }) => {
    setPhoto(saved.photo);
    setFile(null);
    setForm({ altEn: '', credit: '', isHospital: 'true', permission: false });
    toast(message);
    void queryClient.invalidateQueries({ queryKey: ['admin', kind] });
    void queryClient.invalidateQueries({ queryKey: ['public-homepage'] });
  };
  const upload = useMutation({
    mutationFn: () =>
      apiFetch<{ photo: PhotoDto | null }>(
        `${url}?${new URLSearchParams({ ...form, permission: String(form.permission) })}`,
        { method: 'PUT', headers: { 'Content-Type': file!.type }, body: file }
      ),
    onSuccess: onSuccess('The new photo is saved.'),
  });
  const remove = useMutation({
    mutationFn: () => apiFetch<{ photo: PhotoDto | null }>(url, { method: 'DELETE' }),
    onSuccess: onSuccess('The uploaded photo is removed.'),
  });

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        upload.mutate();
      }}
      className="rounded-lg border border-[#D5E8E6] p-5 space-y-4"
    >
      <h3 className="text-lg font-semibold text-[#0B3C49]">Photo</h3>
      <div className={`${portrait ? 'max-w-[240px] aspect-[4/5]' : 'max-w-[420px] aspect-video'} rounded-md overflow-hidden bg-[#D6F0EC]`}>
        {shown ? (
          <img src={shown} alt={preview ? 'Preview of the chosen photo' : 'Current photo'} className="w-full h-full object-cover" />
        ) : (
          <p className="h-full flex items-center justify-center text-sm text-[#45606A]">No photo yet</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className={`${BUTTON_ALT} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0F766E]`}>
          {file ? 'Choose a different photo' : 'Choose a new photo'}
          <input
            type="file"
            id="content-photo"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              upload.reset();
              setFile(e.target.files?.[0] ?? null);
            }}
          />
        </label>
        {isUpload(photo) && !file && (
          <button type="button" disabled={remove.isPending} onClick={() => remove.mutate()} className={BUTTON_ALT}>
            Remove uploaded photo
          </button>
        )}
        <span className="text-xs text-[#45606A]">JPG, PNG or WebP, up to 10 MB, {portrait ? 'at least 400 × 500. It is cropped to a 4:5 portrait.' : 'at least 800 × 450. It is cropped to 16:9.'}</span>
      </div>
      {file && (
        <>
          <div>
            <label htmlFor="photo-kind" className="block mb-1.5 text-sm font-medium text-[#0B3C49]">What does it show?</label>
            <select id="photo-kind" value={form.isHospital} onChange={(e) => setForm({ ...form, isHospital: e.target.value })} className={INPUT}>
              <option value="true">{portrait ? 'The doctor (approved photo)' : 'Our own hospital'}</option>
              <option value="false">A stock photo (the website labels it "Illustrative photo")</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-[#0B3C49]">
              Describe the photo for blind visitors *
              <input id="photo-alt" required minLength={5} maxLength={200} value={form.altEn} onChange={(e) => setForm({ ...form, altEn: e.target.value })} className={`${INPUT} mt-1.5 font-normal`} />
            </label>
          </div>
          <label className="block text-sm font-medium text-[#0B3C49]">
            Photographer or source (optional)
            <input maxLength={160} value={form.credit} onChange={(e) => setForm({ ...form, credit: e.target.value })} className={`${INPUT} mt-1.5 font-normal`} />
          </label>
          <label className="flex items-start gap-3 text-sm text-[#0B3C49]">
            <input id="photo-permission" type="checkbox" required checked={form.permission} onChange={(e) => setForm({ ...form, permission: e.target.checked })} className="mt-1 w-4 h-4 accent-[#0F766E]" />
            The hospital may use this photo, and every person who can be recognised in it has agreed.
          </label>
          <div className="flex gap-3">
            <button type="submit" disabled={upload.isPending} className={BUTTON}>{upload.isPending ? 'Uploading...' : 'Save photo'}</button>
            <button type="button" onClick={() => setFile(null)} className={BUTTON_ALT}>Keep the old photo</button>
          </div>
        </>
      )}
      <SaveError error={upload.error ?? remove.error} />
    </form>
  );
}
