import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminGet,
  adminSend,
  BLOOD_GROUPS,
  type DonorDto,
  type EnquiryDto,
  type HospitalSettingsDto,
  type ServiceRequestDto,
} from '../../services/api';
import { formatKolkataDate } from '../../utils/format';
import { BUTTON, FieldInput, SaveError, type FieldDef, toBody, toForm } from './ContentEditor';

const SELECT = 'min-h-[40px] px-2 py-1.5 rounded-md border border-[#B3CECB] bg-white text-sm text-[#0B3C49]';

export function EnquiriesPanel() {
  const queryClient = useQueryClient();
  const list = useQuery({
    queryKey: ['admin', 'enquiries'],
    queryFn: () => adminGet<EnquiryDto[]>('enquiries'),
    refetchInterval: 10_000,
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminSend('PATCH', `enquiries/${id}`, { status }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin', 'enquiries'] }),
  });

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">Enquiries</h2>
      <SaveError error={list.error ?? update.error} />
      {list.data?.length === 0 && <p className="text-sm text-[#45606A]">No enquiries yet.</p>}
      <ul className="space-y-3">
        {list.data?.map((q) => (
          <li key={q._id} className="rounded-lg border border-[#D5E8E6] p-4 space-y-2 text-sm text-[#45606A]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="text-base font-semibold text-[#0B3C49]">{q.subject}</p>
              <select
                aria-label={`Status of ${q.referenceId}`}
                value={q.status}
                disabled={update.isPending}
                onChange={(e) => update.mutate({ id: q._id, status: e.target.value })}
                className={SELECT}
              >
                <option value="received">New</option>
                <option value="in_review">In review</option>
                <option value="responded">Responded</option>
              </select>
            </div>
            <p className="whitespace-pre-wrap break-words text-[#0B3C49]">{q.message}</p>
            <p>
              {q.fullName} ·{' '}
              <a href={`tel:${q.phone}`} className="text-[#0F766E] hover:underline">
                {q.phone}
              </a>
              {q.email && ` · ${q.email}`} · {formatKolkataDate(q.createdAt)} · {q.referenceId}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RequestsPanel() {
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ['admin', 'requests'], queryFn: () => adminGet<ServiceRequestDto[]>('requests'), refetchInterval: 10_000 });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminSend('PATCH', `requests/${id}`, { status }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin', 'requests'] }),
  });
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">Patient requests</h2>
      <SaveError error={list.error ?? update.error} />
      {list.data?.length === 0 && <p className="text-sm text-[#45606A]">No requests yet.</p>}
      <ul className="space-y-3">
        {list.data?.map((r) => (
          <li key={r._id} className="rounded-lg border border-[#D5E8E6] p-4 space-y-2 text-sm text-[#45606A]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <p className="text-base font-semibold text-[#0B3C49]">
                {r.type === 'blood' ? `Blood needed: ${r.bloodGroup}, ${r.units} unit(s) by ${formatKolkataDate(r.neededBy ?? '')}` : `Second opinion: ${r.department?.name.en ?? 'Department removed'}`}
              </p>
              <select aria-label={`Status of ${r.referenceId}`} value={r.status} disabled={update.isPending} onChange={(e) => update.mutate({ id: r._id, status: e.target.value })} className={SELECT}>
                <option value="received">New</option>
                <option value="in_review">In progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <p className="whitespace-pre-wrap break-words text-[#0B3C49]">{r.details}</p>
            <p>
              {r.user?.fullName} · <a href={`tel:${r.user?.phone}`} className="text-[#0F766E] hover:underline">{r.user?.phone}</a> · {formatKolkataDate(r.createdAt)} · {r.referenceId}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DonorsPanel() {
  const [group, setGroup] = useState('');
  const list = useQuery({ queryKey: ['admin', 'donors'], queryFn: () => adminGet<DonorDto[]>('donors') });
  const shown = list.data?.filter((d) => !group || d.bloodGroup === group);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[#0B3C49]">Blood donors</h2>
        <select aria-label="Blood group" value={group} onChange={(e) => setGroup(e.target.value)} className={SELECT}>
          <option value="">All groups</option>
          {BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>
      <p className="text-sm text-[#45606A]">Volunteers agreed that the hospital may call them. Do not give these numbers to anyone else.</p>
      <SaveError error={list.error} />
      {shown?.length === 0 && <p className="text-sm text-[#45606A]">No donors yet.</p>}
      <ul className="divide-y divide-[#D5E8E6] border-y border-[#D5E8E6]">
        {shown?.map((d) => (
          <li key={d._id} className="py-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#45606A]">
            <strong className="w-10 text-base text-[#B42318]">{d.bloodGroup}</strong>
            <span className="font-medium text-[#0B3C49]">{d.user?.fullName}</span>
            <a href={`tel:${d.user?.phone}`} className="text-[#0F766E] hover:underline">{d.user?.phone}</a>
            <span>{d.area}</span>
            <span>{d.lastDonationDate ? `Last donated ${formatKolkataDate(d.lastDonationDate)}` : 'Last donation not given'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const SETTINGS_FIELDS: FieldDef[] = [
  { key: 'emergencyPhone', label: 'Hospital emergency number', type: 'text', hint: 'Shown in the red emergency box. Test it before saving.' },
  { key: 'ambulancePhone', label: 'Ambulance number', type: 'text' },
  { key: 'emergencyInstructions', label: 'What to do in an emergency', type: 'lines', hint: 'One step per line. Leave blank to show the standard steps.' },
  { key: 'receptionPhone', label: 'Reception number', type: 'text' },
  { key: 'email', label: 'Email', type: 'text' },
  { key: 'address', label: 'Address', type: 'longText' },
  { key: 'opdHours', label: 'Working hours', type: 'shortText' },
  { key: 'whatsappPhone', label: 'WhatsApp number', type: 'text', hint: 'With country code, e.g. +91 98765 43210' },
  { key: 'mapDirectionsUrl', label: 'Google Maps link', type: 'text', hint: 'Starts with https://' },
  { key: 'mapEmbedUrl', label: 'Google Maps embed link', type: 'text', hint: 'Google Maps > Share > Embed a map. Copy only the address inside src="...".' },
  { key: 'aboutOverview', label: 'About the hospital', type: 'longText', required: true },
  { key: 'mission', label: 'Mission', type: 'longText', required: true },
  { key: 'vision', label: 'Vision', type: 'longText', required: true },
  { key: 'careApproach', label: 'Care approach', type: 'longText', required: true },
  { key: 'infrastructure', label: 'Hospital infrastructure', type: 'longText', hint: 'Only facts the hospital has verified.' },
  { key: 'capabilities', label: 'Verified capabilities', type: 'lines', hint: 'One per line. Shown under "Why choose us". Only what the hospital can prove.' },
  { key: 'admissionInfo', label: 'Admission process', type: 'longText' },
  { key: 'dischargeInfo', label: 'Discharge process', type: 'longText' },
  { key: 'visitingHours', label: 'Visiting hours', type: 'longText' },
  { key: 'insuranceInfo', label: 'Insurance and cashless services', type: 'longText' },
  { key: 'insurers', label: 'Insurance companies accepted', type: 'lines', hint: 'One per line. Only companies with a signed agreement.' },
  { key: 'billingInfo', label: 'Billing information', type: 'longText' },
  { key: 'patientGuidelines', label: 'Patient guidelines', type: 'longText' },
  { key: 'virtualTourUrl', label: '360-degree tour link', type: 'text' },
  { key: 'facebookUrl', label: 'Facebook page', type: 'text' },
  { key: 'instagramUrl', label: 'Instagram page', type: 'text' },
  { key: 'youtubeUrl', label: 'YouTube channel', type: 'text' },
  { key: 'linkedinUrl', label: 'LinkedIn page', type: 'text' },
];

export function SettingsPanel() {
  const settings = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: () => adminGet<HospitalSettingsDto>('settings'),
    // Refetching must not overwrite what is being typed.
    staleTime: Infinity,
  });
  if (settings.isError) return <SaveError error={settings.error} />;
  if (!settings.data) return <p className="text-sm text-[#45606A]">Loading...</p>;
  return <SettingsForm settings={settings.data} />;
}

function SettingsForm({ settings }: { settings: HospitalSettingsDto }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => toForm(SETTINGS_FIELDS, settings));
  const save = useMutation({
    mutationFn: () => adminSend<HospitalSettingsDto>('PUT', 'settings', toBody(SETTINGS_FIELDS, form)),
    onSuccess: (saved) => {
      queryClient.setQueryData(['admin', 'settings'], saved);
      void queryClient.invalidateQueries({ queryKey: ['public-homepage'] });
      void queryClient.invalidateQueries({ queryKey: ['public-settings'] });
    },
  });

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-5"
    >
      <h2 className="text-xl font-semibold text-[#0B3C49]">Hospital details</h2>
      {SETTINGS_FIELDS.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          value={form[field.key]}
          onChange={(v) => setForm((prev) => ({ ...prev, [field.key]: v }))}
        />
      ))}
      <SaveError error={save.error} />
      <div className="flex items-center gap-4">
        <button type="submit" disabled={save.isPending} className={BUTTON}>
          {save.isPending ? 'Saving...' : 'Save'}
        </button>
        {save.isSuccess && (
          <span role="status" className="text-sm font-medium text-[#0F766E]">
            Saved. The website is updated.
          </span>
        )}
      </div>
    </form>
  );
}
