import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../components/Toast';
import { apiFetch, documentUrl, type AppointmentDto, type DocumentKind, type PatientDocumentDto } from '../../services/api';
import { formatKolkataDate, hospitalDate } from '../../utils/format';
import { BUTTON, BUTTON_ALT, SaveError } from './ContentEditor';

const INPUT = 'min-h-[40px] px-2.5 py-1.5 rounded-md border border-[#B3CECB] bg-white text-sm text-[#0B3C49]';
const LABEL = 'flex flex-col gap-1 text-sm font-medium text-[#0B3C49]';
const KINDS: Record<DocumentKind, string> = { prescription: 'Prescription', lab_report: 'Lab report', discharge_summary: 'Discharge summary' };

/** Tests, follow-up, video link and documents for one visit. Only the assigned doctor sees this. */
export function VisitCare({ appointment: a }: { appointment: AppointmentDto }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const url = `/api/v1/doctor/appointments/${a._id}`;
  const [kind, setKind] = useState<DocumentKind>('prescription');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [picker, setPicker] = useState(0);
  const [removing, setRemoving] = useState('');
  const documents = useQuery({
    queryKey: ['doctor', 'documents', a._id],
    queryFn: () => apiFetch<Pick<PatientDocumentDto, '_id' | 'kind' | 'title' | 'createdAt'>[]>(`${url}/documents`),
  });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['doctor', 'documents', a._id] });
    void queryClient.invalidateQueries({ queryKey: ['doctor', 'appointments'] });
  };
  const plan = useMutation({
    mutationFn: (body: object) => apiFetch(`${url}/plan`, { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => toast('Visit plan saved. The patient can see it.'),
    onSettled: refresh,
  });
  const upload = useMutation({
    mutationFn: () => apiFetch(`${url}/documents?${new URLSearchParams({ kind, title })}`, { method: 'POST', headers: { 'Content-Type': file!.type }, body: file }),
    onSuccess: () => {
      toast('Document added. The patient is notified.');
      setTitle('');
      setFile(null);
      setPicker((n) => n + 1);
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/doctor/documents/${id}`, { method: 'DELETE' }),
    onSettled: () => {
      setRemoving('');
      refresh();
    },
  });

  return (
    <div className="rounded-lg bg-page p-4 space-y-5">
      <form
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          plan.mutate(Object.fromEntries(new FormData(e.currentTarget)));
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className={LABEL}>
          Tests
          <select name="tests" defaultValue={a.tests} key={a.tests} className={INPUT}>
            <option value="none">Not needed</option>
            <option value="ordered">Ordered</option>
            <option value="done">Done</option>
          </select>
        </label>
        <label className={LABEL}>
          Follow-up date
          <input name="followUpDate" type="date" min={hospitalDate(1)} defaultValue={a.followUpDate ?? ''} className={INPUT} />
        </label>
        {a.consultationType === 'video' && (
          <label className={`${LABEL} grow min-w-[220px]`}>
            Video call link (only the patient sees it)
            <input name="meetingUrl" type="url" pattern="https://.*" placeholder="https://" defaultValue={a.meetingUrl ?? ''} className={INPUT} />
          </label>
        )}
        <button type="submit" disabled={plan.isPending} className={BUTTON}>Save plan</button>
      </form>
      <SaveError error={plan.error ?? upload.error ?? remove.error ?? documents.error} />

      <div className="space-y-3 border-t border-[#D5E8E6] pt-4">
        <h3 className="text-sm font-semibold text-[#0B3C49]">Documents for {a.patient.fullName}</h3>
        <ul className="space-y-1.5 text-sm">
          {documents.data?.map((d) => (
            <li key={d._id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <a href={documentUrl(d._id)} download className="text-[#0F766E] font-medium hover:underline">{d.title}</a>
              <span className="text-[#45606A]">{KINDS[d.kind]} · {formatKolkataDate(d.createdAt)}</span>
              <button type="button" disabled={remove.isPending} onClick={() => (removing === d._id ? remove.mutate(d._id) : setRemoving(d._id))} className="text-[#B42318] font-medium hover:underline cursor-pointer">
                {removing === d._id ? 'Yes, remove it' : 'Remove'}
              </button>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            upload.mutate();
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <label className={LABEL}>
            Type
            <select value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)} className={INPUT}>
              {Object.entries(KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className={`${LABEL} grow min-w-[160px]`}>
            Title
            <input required minLength={2} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT} />
          </label>
          <label className={LABEL}>
            File (PDF, JPG or PNG, up to 5 MB)
            <input key={picker} type="file" required accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={INPUT} />
          </label>
          <button type="submit" disabled={!file || upload.isPending} className={BUTTON_ALT}>{upload.isPending ? 'Adding...' : 'Add document'}</button>
        </form>
      </div>
    </div>
  );
}
