import { Navigate, NavLink, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SaveError } from '../features/admin/ContentEditor';
import { ScheduleForm } from '../features/admin/ScheduleForm';
import { StaffAppointments } from '../features/admin/StaffAppointments';
import { useAuth } from '../hooks/useAuth';
import { apiFetch, type ScheduleDto } from '../services/api';

const TABS = [
  ['appointments', 'My appointments'],
  ['timings', 'My timings'],
];

/** Screens for a doctor's own patients and hours. English only, like the admin screens. */
export function DoctorPage() {
  const { tab } = useParams();
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-[60vh] bg-page" aria-busy="true" />;
  if (!user) return <Navigate to="/sign-in" state={{ from: '/doctor' }} replace />;
  if (user.role !== 'doctor') return <Navigate to="/account" replace />;
  if (!TABS.some(([id]) => id === tab)) return <Navigate to="/doctor/appointments" replace />;

  return (
    <section lang="en" className="bg-page py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-5">
        <h1 className="text-2xl font-semibold text-[#0B3C49]">Doctor</h1>
        <nav aria-label="Doctor sections" className="flex flex-wrap gap-2">
          {TABS.map(([id, label]) => (
            <NavLink
              key={id}
              to={`/doctor/${id}`}
              className={({ isActive }) =>
                `min-h-[40px] inline-flex items-center px-3.5 rounded-md border text-sm font-medium ${
                  isActive
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-white border-[#B3CECB] text-[#0B3C49] hover:border-[#0F766E]'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="rounded-lg border border-[#D5E8E6] bg-white p-5 sm:p-7">
          {tab === 'appointments' ? <StaffAppointments scope="doctor" /> : <OwnSchedule />}
        </div>
      </div>
    </section>
  );
}

function OwnSchedule() {
  const schedule = useQuery({
    queryKey: ['doctor', 'schedule'],
    queryFn: () => apiFetch<ScheduleDto | null>('/api/v1/doctor/schedule'),
  });
  if (schedule.isError) return <SaveError error={schedule.error} />;
  if (schedule.isLoading) return <p className="text-sm text-[#45606A]">Loading...</p>;
  return (
    <div className="space-y-5">
      <h2 className="text-xl font-semibold text-[#0B3C49]">My timings</h2>
      <ScheduleForm schedule={schedule.data ?? null} url="/api/v1/doctor/schedule" />
    </div>
  );
}
