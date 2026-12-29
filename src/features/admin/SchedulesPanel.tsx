import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminGet, type DoctorScheduleDto } from '../../services/api';
import { BUTTON_ALT, SaveError } from './ContentEditor';
import { ScheduleForm } from './ScheduleForm';

export const useSchedules = (enabled = true) =>
  useQuery({ queryKey: ['admin', 'schedules'], queryFn: () => adminGet<DoctorScheduleDto[]>('schedules'), enabled });

export function SchedulesPanel() {
  const [openId, setOpenId] = useState('');
  const list = useSchedules();
  const open = list.data?.find((x) => x.doctor._id === openId);

  if (open) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-[#0B3C49]">{open.doctor.name.en}</h2>
          <button type="button" onClick={() => setOpenId('')} className={BUTTON_ALT}>
            Back to all doctors
          </button>
        </div>
        <ScheduleForm schedule={open.schedule} url={`/api/v1/admin/schedules/${openId}`} />
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">Doctor timings</h2>
      <SaveError error={list.error} />
      {list.isLoading && <p className="text-sm text-[#45606A]">Loading...</p>}
      {list.data?.length === 0 && <p className="text-sm text-[#45606A]">Add a doctor first, under Doctors.</p>}
      <ul className="divide-y divide-[#D5E8E6] border-y border-[#D5E8E6]">
        {list.data?.map(({ doctor, schedule }) => (
          <li key={doctor._id} className="py-3 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="font-medium text-[#0B3C49] truncate">{doctor.name.en}</p>
              <p className={`text-xs font-semibold ${schedule?.days.length ? 'text-[#0F766E]' : 'text-[#45606A]'}`}>
                {!schedule?.days.length
                  ? 'No timings yet. Cannot be booked'
                  : doctor.status === 'published'
                    ? 'Open for online booking'
                    : 'Timings saved. The doctor is still a draft'}
              </p>
            </div>
            <button type="button" onClick={() => setOpenId(doctor._id)} className={BUTTON_ALT}>
              Set timings
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
