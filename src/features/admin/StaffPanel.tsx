import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../components/Toast';
import { useAuth } from '../../hooks/useAuth';
import { adminGet, adminSend, type StaffDto } from '../../services/api';
import { BUTTON, BUTTON_ALT, SaveError } from './ContentEditor';
import { useSchedules } from './SchedulesPanel';

const ROLE_LABELS: Record<string, string> = {
  patient: 'Patient (no staff access)',
  receptionist: 'Receptionist',
  doctor: 'Doctor',
  nurse: 'Nurse',
  lab_technician: 'Lab technician',
  pharmacist: 'Pharmacist',
  billing_staff: 'Billing staff',
  hospital_admin: 'Hospital admin',
  super_admin: 'Super admin',
};
const INPUT = 'min-h-[42px] px-3 py-2 rounded-md border border-[#B3CECB] bg-white text-[15px] text-[#0B3C49]';

export function StaffPanel() {
  const [phone, setPhone] = useState('');
  const [selected, setSelected] = useState<StaffDto | null>(null);
  const staff = useQuery({ queryKey: ['admin', 'staff'], queryFn: () => adminGet<StaffDto[]>('staff') });
  const lookup = useMutation({
    mutationFn: () => adminGet<StaffDto>(`staff/lookup?phone=${encodeURIComponent(phone)}`),
    onSuccess: setSelected,
  });

  if (selected) return <RoleForm key={selected._id} person={selected} onDone={() => setSelected(null)} />;
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">Staff logins</h2>
      <form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          lookup.mutate();
        }}
        className="space-y-2"
      >
        <label htmlFor="staff-phone" className="block text-sm font-medium text-[#0B3C49]">
          Give someone staff access
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="staff-phone" type="tel" required placeholder="Mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} className={INPUT} />
          <button type="submit" disabled={lookup.isPending} className={BUTTON}>
            Find account
          </button>
        </div>
        <p className="text-xs text-[#45606A]">The person must first register on the website with this number.</p>
      </form>
      <SaveError error={lookup.error ?? staff.error} />
      <ul className="divide-y divide-[#D5E8E6] border-y border-[#D5E8E6]">
        {staff.data?.map((s) => (
          <li key={s._id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-[#0B3C49] truncate">{s.fullName}</p>
              <p className="text-xs text-[#45606A]">
                {ROLE_LABELS[s.role] ?? s.role}
                {s.doctor && ` (${s.doctor.name.en})`} · {s.phone}
              </p>
            </div>
            <button type="button" onClick={() => setSelected(s)} className={BUTTON_ALT}>
              Change
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RoleForm({ person, onDone }: { person: StaffDto; onDone: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [role, setRole] = useState(person.role);
  const [doctorId, setDoctorId] = useState(person.doctor?._id ?? '');
  const doctors = useSchedules();
  const save = useMutation({
    mutationFn: () => adminSend('PUT', `staff/${person._id}`, { role, ...(role === 'doctor' ? { doctorId } : {}) }),
    onSuccess: () => {
      toast(`${person.fullName} is now: ${ROLE_LABELS[role]}`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
      onDone();
    },
  });
  const roles = Object.keys(ROLE_LABELS).filter(
    (r) => r === person.role || (r !== 'super_admin' && (r !== 'hospital_admin' || user?.role === 'super_admin'))
  );

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
      className="space-y-5"
    >
      <h2 className="text-xl font-semibold text-[#0B3C49]">{person.fullName}</h2>
      <p className="text-sm text-[#45606A]">{person.phone}</p>
      <div>
        <label htmlFor="staff-role" className="block mb-1.5 text-sm font-medium text-[#0B3C49]">Access</label>
        <select id="staff-role" value={role} onChange={(e) => setRole(e.target.value)} className={INPUT}>
          {roles.map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
      </div>
      {role === 'doctor' && (
        <div>
          <label htmlFor="staff-doctor" className="block mb-1.5 text-sm font-medium text-[#0B3C49]">Which doctor is this?</label>
          <select id="staff-doctor" required value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className={INPUT}>
            <option value="">Choose the doctor</option>
            {doctors.data?.map(({ doctor }) => (
              <option key={doctor._id} value={doctor._id}>{doctor.name.en}</option>
            ))}
          </select>
          <p className="mt-1 text-xs text-[#45606A]">This login will see the patient details of this doctor's appointments.</p>
        </div>
      )}
      <SaveError error={save.error} />
      <div className="flex gap-3">
        <button type="submit" disabled={save.isPending} className={BUTTON}>{save.isPending ? 'Saving...' : 'Save'}</button>
        <button type="button" onClick={onDone} className={BUTTON_ALT}>Back without saving</button>
      </div>
    </form>
  );
}
