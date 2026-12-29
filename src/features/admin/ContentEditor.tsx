import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PhotoEditor } from './PhotoEditor';
import { adminGet, adminSend, ApiClientError, HEALTH_CONCERNS, type LocalizedText } from '../../services/api';

type Item = Record<string, any>;
type FieldType =
  | 'shortText'
  | 'longText'
  | 'lines'
  | 'words'
  | 'rupees'
  | 'number'
  | 'checkbox'
  | 'department'
  | 'category'
  | 'galleryCategory'
  | 'optionalNumber'
  | 'date'
  | 'eventType'
  | 'concerns'
  | 'availability'
  | 'dates'
  | 'text';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
}

export const CONTENT: Record<string, { title: string; singular: string; fields: FieldDef[] }> = {
  departments: {
    title: 'Departments',
    singular: 'department',
    fields: [
      { key: 'name', label: 'Name', type: 'shortText', required: true },
      { key: 'shortDescription', label: 'Short description', type: 'shortText', required: true },
      { key: 'overview', label: 'Overview', type: 'longText', required: true },
      { key: 'category', label: 'Group', type: 'category' },
      { key: 'clinicalFocus', label: 'Clinical focus', type: 'lines', hint: 'One item per line.' },
    ],
  },
  doctors: {
    title: 'Doctors',
    singular: 'doctor',
    fields: [
      { key: 'name', label: 'Name', type: 'shortText', required: true },
      { key: 'department', label: 'Department', type: 'department', required: true },
      { key: 'designation', label: 'Designation', type: 'shortText', required: true },
      { key: 'qualifications', label: 'Qualifications', type: 'words', hint: 'Separate with commas, e.g. MBBS, MD' },
      { key: 'languagesSpoken', label: 'Languages spoken', type: 'words', hint: 'Separate with commas.' },
      { key: 'consultationFeePaise', label: 'Consultation fee (₹)', type: 'rupees', hint: 'Leave blank to hide the fee.' },
      { key: 'experienceYears', label: 'Years of experience', type: 'optionalNumber', hint: 'Leave blank until the doctor confirms it.' },
      { key: 'bio', label: 'About the doctor', type: 'longText', hint: 'Shown on the profile page.' },
    ],
  },
  packages: {
    title: 'Health packages',
    singular: 'package',
    fields: [
      { key: 'name', label: 'Name', type: 'shortText', required: true },
      { key: 'audience', label: 'Who it is for', type: 'shortText', required: true },
      { key: 'summary', label: 'Summary', type: 'longText', required: true },
      { key: 'estimatedDuration', label: 'Duration', type: 'shortText', required: true },
      { key: 'pricePaise', label: 'Price (₹)', type: 'rupees' },
      { key: 'fastingRequired', label: 'Fasting required', type: 'checkbox' },
      { key: 'includedTests', label: 'Included tests', type: 'lines', hint: 'One test per line.' },
      { key: 'concerns', label: 'Suggest for these concerns', type: 'concerns', hint: 'Tick only after the medical team approves. Without a tick, the package finder never suggests this package.' },
      { key: 'minAge', label: 'Youngest age', type: 'optionalNumber' },
      { key: 'maxAge', label: 'Oldest age', type: 'optionalNumber' },
    ],
  },
  facilities: {
    title: 'Facilities',
    singular: 'facility',
    fields: [
      { key: 'name', label: 'Name', type: 'shortText', required: true },
      { key: 'category', label: 'Category', type: 'shortText', required: true },
      { key: 'summary', label: 'Summary', type: 'longText', required: true },
      { key: 'highlights', label: 'Highlights', type: 'lines', hint: 'One item per line.' },
    ],
  },
  gallery: {
    title: 'Gallery',
    singular: 'gallery picture',
    fields: [
      { key: 'name', label: 'Caption', type: 'shortText', required: true },
      { key: 'category', label: 'Shows', type: 'galleryCategory' },
    ],
  },
  articles: {
    title: 'Health articles',
    singular: 'article',
    fields: [
      { key: 'title', label: 'Title', type: 'shortText', required: true },
      { key: 'category', label: 'Topic', type: 'shortText', required: true },
      { key: 'excerpt', label: 'Short summary', type: 'longText', required: true },
      { key: 'body', label: 'Article', type: 'longText', required: true, hint: 'Leave an empty line between paragraphs.' },
      { key: 'authorLabel', label: 'Reviewed by', type: 'shortText', required: true, hint: 'The doctor who checked this article.' },
      { key: 'videoUrl', label: 'Video link', type: 'text', hint: 'Optional. Starts with https://' },
      { key: 'readingMinutes', label: 'Reading time (minutes)', type: 'number' },
    ],
  },
  events: {
    title: 'Camps and events',
    singular: 'event',
    fields: [
      { key: 'name', label: 'Name', type: 'shortText', required: true },
      { key: 'type', label: 'Type', type: 'eventType' },
      { key: 'date', label: 'Date', type: 'date', required: true, hint: 'It leaves the website by itself after this day.' },
      { key: 'timing', label: 'Time', type: 'shortText', required: true, hint: 'For example, 9 am to 1 pm' },
      { key: 'location', label: 'Place', type: 'shortText', required: true },
      { key: 'summary', label: 'Details', type: 'longText', required: true },
      { key: 'isFree', label: 'Free for everyone', type: 'checkbox' },
    ],
  },
  tips: {
    title: 'Health tips',
    singular: 'tip',
    fields: [
      { key: 'title', label: 'Title', type: 'shortText', required: true },
      { key: 'body', label: 'Tip', type: 'longText', required: true },
      { key: 'reviewedBy', label: 'Reviewed by', type: 'shortText', required: true, hint: 'The doctor who checked this tip.' },
    ],
  },
  testimonials: {
    title: 'Patient feedback',
    singular: 'feedback',
    fields: [
      { key: 'patientDisplayName', label: 'Name to show', type: 'shortText', required: true, hint: 'As agreed with the patient, e.g. first name only.' },
      { key: 'departmentLabel', label: 'Department', type: 'shortText', required: true },
      { key: 'quote', label: 'What the patient said', type: 'longText', required: true },
      { key: 'patientConsentGiven', label: 'The patient agreed in writing to publish this', type: 'checkbox' },
    ],
  },
};

const PHOTO_KINDS = ['departments', 'doctors', 'facilities', 'gallery', 'articles'];
const titleOf = (item: Item): string => (item.name ?? item.title ?? item.patientDisplayName).en;

const INPUT = 'w-full min-h-[42px] px-3 py-2 rounded-md border border-[#B3CECB] bg-white text-[15px] text-[#0B3C49]';
export const BUTTON =
  'inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] disabled:opacity-60 text-white text-sm font-medium cursor-pointer';
export const BUTTON_ALT =
  'inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-md border border-[#0B3C49]/25 bg-white hover:bg-page text-[#0B3C49] text-sm font-medium cursor-pointer';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Form values are what the inputs hold; toForm and toBody convert from and to the API shape. */
export function toForm(fields: FieldDef[], item: Item): Item {
  const form: Item = {};
  for (const { key, type } of fields) {
    const v = item[key];
    if (type === 'shortText' || type === 'longText') form[key] = v?.en ?? '';
    else if (type === 'lines')
      form[key] = (v ?? []).map((x: LocalizedText) => x.en).join('\n');
    else if (type === 'words') form[key] = (v ?? []).join(', ');
    else if (type === 'rupees') form[key] = typeof v === 'number' ? String(v / 100) : '';
    else if (type === 'checkbox') form[key] = Boolean(v);
    else if (type === 'category') form[key] = v ?? 'medical';
    else if (type === 'eventType') form[key] = v ?? 'camp';
    else if (type === 'concerns') form[key] = v ?? [];
    else if (type === 'galleryCategory') form[key] = v ?? 'building';
    else if (type === 'number') form[key] = v ?? 3;
    else form[key] = v ?? '';
  }
  return form;
}

export function toBody(fields: FieldDef[], form: Item): Item {
  const body: Item = {};
  for (const { key, type } of fields) {
    const v = form[key];
    if (type === 'lines') {
      body[key] = v.split('\n').map((x: string) => ({ en: x.trim() })).filter((x: { en: string }) => x.en);
    } else if (type === 'shortText' || type === 'longText') body[key] = { en: v };
    else if (type === 'optionalNumber') body[key] = v === '' ? null : Number(v);
    else if (type === 'words') body[key] = v.split(',').map((x: string) => x.trim()).filter(Boolean);
    else if (type === 'rupees') body[key] = v === '' ? null : Math.round(Number(v) * 100);
    else body[key] = v;
  }
  return body;
}

export function SaveError({ error }: { error: unknown }) {
  if (!error) return null;
  const fields = error instanceof ApiClientError ? error.fields : undefined;
  return (
    <div role="alert" className="rounded-md border border-[#B42318]/35 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B42318]">
      <p>{error instanceof Error ? error.message : 'Could not save.'}</p>
      {fields && (
        <ul className="mt-1 list-disc pl-5">
          {Object.entries(fields).map(([field, message]) => (
            <li key={field}>
              {field}: {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FieldInput({
  field,
  value,
  onChange,
  departments = [],
}: {
  field: FieldDef;
  value: any;
  onChange: (value: any) => void;
  departments?: Item[];
}) {
  const id = `field-${field.key}`;
  const label = `${field.label}${field.required ? ' *' : ''}`;
  let control: ReactNode;

  if (field.type === 'longText' || field.type === 'lines') {
    control = (
      <textarea id={id} rows={field.key === 'body' ? 14 : 4} required={field.required} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT} />
    );
  } else if (field.type === 'checkbox') {
    return (
      <label className="flex items-center gap-3 text-sm font-medium text-[#0B3C49]">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 accent-[#0F766E]" />
        {label}
      </label>
    );
  } else if (field.type === 'department') {
    control = (
      <select id={id} required value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
        <option value="">Choose a department</option>
        {departments.map((d) => (
          <option key={d._id} value={d._id}>
            {d.name.en}
            {d.status === 'draft' ? ' (draft)' : ''}
          </option>
        ))}
      </select>
    );
  } else if (field.type === 'category') {
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
        <option value="medical">Medical</option>
        <option value="surgical">Surgical</option>
        <option value="women_children">Women and children</option>
        <option value="critical">Emergency and critical care</option>
        <option value="diagnostics">Diagnostics and therapy</option>
      </select>
    );
  } else if (field.type === 'galleryCategory') {
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
        <option value="building">Hospital building</option>
        <option value="reception">Reception</option>
        <option value="waiting">Waiting area</option>
        <option value="consultation">Consultation rooms</option>
        <option value="rooms">Patient rooms</option>
        <option value="diagnostics">Diagnostic facilities</option>
        <option value="equipment">Medical equipment</option>
        <option value="infrastructure">Other infrastructure</option>
      </select>
    );
  } else if (field.type === 'eventType') {
    control = (
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={INPUT}>
        <option value="camp">Health camp</option>
        <option value="awareness">Awareness programme</option>
        <option value="vaccination">Vaccination drive</option>
      </select>
    );
  } else if (field.type === 'concerns') {
    return (
      <fieldset>
        <legend className="block text-sm font-medium text-[#0B3C49] mb-1.5">{label}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {HEALTH_CONCERNS.map((c) => (
            <label key={c} className="inline-flex items-center gap-2 text-sm capitalize text-[#0B3C49]">
              <input type="checkbox" className="w-4 h-4 accent-[#0F766E]" checked={value.includes(c)} onChange={(e) => onChange(e.target.checked ? [...value, c] : value.filter((x: string) => x !== c))} />
              {c}
            </label>
          ))}
        </div>
        {field.hint && <p className="mt-1 text-xs text-[#45606A]">{field.hint}</p>}
      </fieldset>
    );
  } else if (field.type === 'availability') {
    const setSession = (i: number, patch: Item) =>
      onChange({ ...value, sessions: value.sessions.map((s: Item, j: number) => (i === j ? { ...s, ...patch } : s)) });
    control = (
      <div className="rounded-md border border-[#D5E8E6] p-4 space-y-4">
        <div className="flex flex-wrap gap-3">
          {DAYS.map((name, day) => (
            <label key={name} className="inline-flex items-center gap-1.5 text-sm text-[#0B3C49]">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#0F766E]"
                checked={value.days.includes(day)}
                onChange={(e) =>
                  onChange({
                    ...value,
                    days: e.target.checked ? [...value.days, day].sort() : value.days.filter((d: number) => d !== day),
                  })
                }
              />
              {name}
            </label>
          ))}
        </div>
        {value.sessions.map((s: Item, i: number) => (
          <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
            <input type="time" required aria-label={`Session ${i + 1} start`} value={s.start} onChange={(e) => setSession(i, { start: e.target.value })} className={`${INPUT} !w-auto`} />
            to
            <input type="time" required aria-label={`Session ${i + 1} end`} value={s.end} onChange={(e) => setSession(i, { end: e.target.value })} className={`${INPUT} !w-auto`} />
            <button
              type="button"
              onClick={() => onChange({ ...value, sessions: value.sessions.filter((_: Item, j: number) => j !== i) })}
              className="px-2 py-1 text-[#B42318] hover:underline cursor-pointer"
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          {value.sessions.length < 3 && (
            <button
              type="button"
              onClick={() => onChange({ ...value, sessions: [...value.sessions, { start: '17:00', end: '20:00' }] })}
              className={BUTTON_ALT}
            >
              Add session
            </button>
          )}
          <label className="inline-flex items-center gap-2 text-sm text-[#0B3C49]">
            Minutes per patient
            <input
              type="number"
              min={5}
              max={120}
              required
              value={value.slotMinutes}
              onChange={(e) => onChange({ ...value, slotMinutes: Number(e.target.value) })}
              className={`${INPUT} !w-20`}
            />
          </label>
        </div>
        <p className="text-xs text-[#45606A]">Tick at least one day to open online booking for this doctor.</p>
      </div>
    );
  } else if (field.type === 'dates') {
    control = (
      <div className="flex flex-wrap items-center gap-2">
        {value.map((d: string) => (
          <button
            key={d}
            type="button"
            aria-label={`Remove ${d}`}
            onClick={() => onChange(value.filter((x: string) => x !== d))}
            className="px-3 py-1.5 rounded-md bg-[#D6F0EC] text-sm text-[#0B3C49] cursor-pointer"
          >
            {d} ×
          </button>
        ))}
        <LeaveDateInput id={id} onAdd={(d) => !value.includes(d) && onChange([...value, d].sort())} />
      </div>
    );
  } else {
    control = (
      <input
        id={id}
        type={['rupees', 'number', 'optionalNumber'].includes(field.type) ? 'number' : field.type === 'date' ? 'date' : 'text'}
        min={0}
        step={field.type === 'rupees' ? '0.01' : undefined}
        required={field.required}
        value={value}
        onChange={(e) => onChange(field.type === 'number' ? Number(e.target.value) : e.target.value)}
        className={INPUT}
      />
    );
  }

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[#0B3C49] mb-1.5">
        {label}
      </label>
      {control}
      {field.hint && <p className="mt-1 text-xs text-[#45606A]">{field.hint}</p>}
    </div>
  );
}

function LeaveDateInput({ id, onAdd }: { id: string; onAdd: (date: string) => void }) {
  const [draft, setDraft] = useState('');
  return (
    <>
      <input id={id} type="date" value={draft} onChange={(e) => setDraft(e.target.value)} className={`${INPUT} !w-auto`} />
      <button
        type="button"
        disabled={!draft}
        onClick={() => {
          onAdd(draft);
          setDraft('');
        }}
        className={BUTTON_ALT}
      >
        Add date
      </button>
    </>
  );
}

export function ContentEditor({ kind }: { kind: string }) {
  const { title, singular } = CONTENT[kind];
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Item | null>(null);
  const items = useQuery({ queryKey: ['admin', kind], queryFn: () => adminGet<Item[]>(kind) });

  const toggle = useMutation({
    mutationFn: (item: Item) =>
      adminSend('PATCH', `departments/${item._id}/status`, {
        status: item.status === 'published' ? 'draft' : 'published',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'departments'] });
      void queryClient.invalidateQueries({ queryKey: ['public-homepage'] });
    },
  });

  if (editing) {
    return (
      <div className="space-y-8">
        <ContentForm key={editing._id ?? 'new'} kind={kind} item={editing} onDone={() => setEditing(null)} />
        {PHOTO_KINDS.includes(kind) && editing._id && <PhotoEditor kind={kind} id={editing._id} initial={editing.photo} />}
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-[#0B3C49]">{title}</h2>
        <button type="button" onClick={() => setEditing({})} className={BUTTON}>
          Add {singular}
        </button>
      </div>
      {kind === 'doctors' && (
        <p className="text-sm text-[#45606A]">
          Consultation days, hours and leave are set under Doctor timings. A doctor can be booked only after that.
        </p>
      )}
      {kind === 'gallery' && (
        <p className="text-sm text-[#45606A]">Save the caption first, then open it again to add the photo.</p>
      )}
      {kind === 'testimonials' && (
        <p className="text-sm text-[#45606A]">
          Feedback sent by patients after a finished visit waits here for your approval. Add only what a patient really said. It appears on the website after you tick the consent box and "Show on the website".
        </p>
      )}
      <SaveError error={items.error ?? toggle.error} />
      {kind === 'departments' && (
        <p className="text-sm text-[#45606A]">
          Switching a department off hides it, and its doctors, from the website and from new bookings. Existing
          appointments stay.
        </p>
      )}
      {items.data?.length === 0 && <p className="text-sm text-[#45606A]">Nothing added yet.</p>}
      <ul className="divide-y divide-[#D5E8E6] border-y border-[#D5E8E6]">
        {items.data?.map((item) => (
          <li key={item._id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-[#0B3C49] truncate">{titleOf(item)}</p>
              <p className={`text-xs font-semibold ${item.status === 'published' ? 'text-[#0F766E]' : 'text-[#45606A]'}`}>
                {item.status !== 'published' ? 'Draft (hidden)' : kind === 'gallery' && !item.photo ? 'Waiting for a photo' : 'On the website'}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              {kind === 'departments' && (
                <button
                  type="button"
                  disabled={toggle.isPending}
                  aria-label={`${item.status === 'published' ? 'Switch off' : 'Switch on'} ${item.name.en}`}
                  onClick={() => toggle.mutate(item)}
                  className={BUTTON_ALT}
                >
                  {item.status === 'published' ? 'Switch off' : 'Switch on'}
                </button>
              )}
              <button type="button" onClick={() => setEditing(item)} className={BUTTON_ALT}>
                {PHOTO_KINDS.includes(kind) ? 'Edit and photo' : 'Edit'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContentForm({ kind, item, onDone }: { kind: string; item: Item; onDone: () => void }) {
  const { singular, fields } = CONTENT[kind];
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => toForm(fields, item));
  const [published, setPublished] = useState(item.status === 'published');
  const [order, setOrder] = useState<number>(item.displayOrder ?? 100);
  const departments = useQuery({
    queryKey: ['admin', 'departments'],
    queryFn: () => adminGet<Item[]>('departments'),
    enabled: kind === 'doctors',
  });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...toBody(fields, form),
        ...(kind === 'testimonials' ? {} : { displayOrder: order }),
        status: published ? 'published' : 'draft',
      };
      return item._id ? adminSend('PUT', `${kind}/${item._id}`, body) : adminSend('POST', kind, body);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', kind] });
      void queryClient.invalidateQueries({ queryKey: ['public-homepage'] });
      onDone();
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
      <h2 className="text-xl font-semibold text-[#0B3C49]">
        {item._id ? `Edit ${singular}` : `Add ${singular}`}
      </h2>
      {fields.map((field) => (
        <FieldInput
          key={field.key}
          field={field}
          value={form[field.key]}
          departments={departments.data}
          onChange={(v) => setForm((prev) => ({ ...prev, [field.key]: v }))}
        />
      ))}
      {!['testimonials', 'articles'].includes(kind) && (
        <FieldInput
          field={{ key: 'displayOrder', label: 'Position in the list', type: 'number', hint: 'Smaller numbers come first.' }}
          value={order}
          onChange={setOrder}
        />
      )}
      <FieldInput
        field={{ key: 'published', label: 'Show on the website', type: 'checkbox' }}
        value={published}
        onChange={setPublished}
      />
      <SaveError error={save.error} />
      <div className="flex gap-3">
        <button type="submit" disabled={save.isPending} className={BUTTON}>
          {save.isPending ? 'Saving...' : 'Save'}
        </button>
        <button type="button" onClick={onDone} className={BUTTON_ALT}>
          Back without saving
        </button>
      </div>
    </form>
  );
}
