import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../components/Toast';
import { apiFetch, type ConsultationType, type ScheduleDto } from '../../services/api';
import { BUTTON, FieldInput, SaveError } from './ContentEditor';

const TYPES: [ConsultationType, string][] = [
  ['in_person', 'In person at the hospital'],
  ['phone', 'Phone call'],
  ['video', 'Video call (you add the link to each visit)'],
];
const CHECK = 'flex items-center gap-3 text-sm text-[#0B3C49]';

/** Used by the desk for any doctor and by doctors for themselves; only the address differs. */
export function ScheduleForm({ schedule, url }: { schedule: ScheduleDto | null; url: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<ScheduleDto>({
    days: schedule?.days ?? [],
    sessions: schedule?.sessions ?? [{ start: '09:00', end: '13:00' }],
    slotMinutes: schedule?.slotMinutes ?? 15,
    leaveDates: schedule?.leaveDates ?? [],
    consultationTypes: schedule?.consultationTypes ?? ['in_person'],
    requiresApproval: schedule?.requiresApproval ?? false,
  });
  const save = useMutation({
    mutationFn: () =>
      apiFetch<{ bookingsOutsideHours: number }>(url, { method: 'PUT', body: JSON.stringify(form) }),
    onSuccess: () => {
      toast('Timings saved. Online booking is updated.');
      for (const key of [['admin', 'schedules'], ['doctor', 'schedule'], ['public-homepage'], ['calendar'], ['slots']]) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
  const patch = (value: Partial<ScheduleDto>) => setForm((prev) => ({ ...prev, ...value }));
  const outside = save.data?.bookingsOutsideHours ?? 0;

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-5"
    >
      <FieldInput
        field={{ key: 'availability', label: 'Consultation days and hours', type: 'availability' }}
        value={{ days: form.days, sessions: form.sessions, slotMinutes: form.slotMinutes }}
        onChange={patch}
      />
      <FieldInput
        field={{ key: 'leaveDates', label: 'Leave dates', type: 'dates' }}
        value={form.leaveDates}
        onChange={(leaveDates) => patch({ leaveDates })}
      />
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium text-[#0B3C49]">Consultation types offered</legend>
        {TYPES.map(([type, label]) => (
          <label key={type} className={CHECK}>
            <input
              type="checkbox"
              className="w-4 h-4 accent-[#0F766E]"
              checked={form.consultationTypes.includes(type)}
              onChange={(e) =>
                patch({
                  consultationTypes: TYPES.map(([x]) => x).filter((x) =>
                    x === type ? e.target.checked : form.consultationTypes.includes(x)
                  ),
                })
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <label className={CHECK}>
        <input
          type="checkbox"
          className="w-4 h-4 accent-[#0F766E]"
          checked={form.requiresApproval}
          onChange={(e) => patch({ requiresApproval: e.target.checked })}
        />
        The hospital desk must approve each booking
      </label>
      <SaveError error={save.error} />
      {outside > 0 && (
        <p role="alert" className="rounded-md bg-[#FEF3C7] px-4 py-3 text-sm text-[#92400E]">
          {outside} existing appointment{outside === 1 ? ' is' : 's are'} outside these hours. They were kept. Please
          reschedule or cancel them from Appointments.
        </p>
      )}
      <button type="submit" disabled={save.isPending} className={BUTTON}>
        {save.isPending ? 'Saving...' : 'Save timings'}
      </button>
    </form>
  );
}
