import { Navigate, NavLink, useParams } from 'react-router-dom';
import { CONTENT, ContentEditor } from '../features/admin/ContentEditor';
import { DonorsPanel, EnquiriesPanel, RequestsPanel, SettingsPanel } from '../features/admin/DeskPanels';
import { SchedulesPanel } from '../features/admin/SchedulesPanel';
import { StaffPanel } from '../features/admin/StaffPanel';
import { StaffAppointments } from '../features/admin/StaffAppointments';
import { useAuth } from '../hooks/useAuth';

/** Staff screens. */
export function AdminPage() {
  const { tab } = useParams();
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-[60vh] bg-page" aria-busy="true" />;
  if (!user) return <Navigate to="/sign-in" state={{ from: '/admin' }} replace />;

  const { desk, content, staff, settings } = user.adminAreas;
  const tabs = [
    ...(desk ? [['appointments', 'Appointments'], ['schedules', 'Doctor timings'], ['enquiries', 'Enquiries'], ['requests', 'Patient requests'], ['donors', 'Blood donors']] : []),
    ...(content ? Object.entries(CONTENT).map(([kind, c]) => [kind, c.title]) : []),
    ...(staff ? [['staff', 'Staff logins']] : []),
    ...(settings ? [['settings', 'Hospital details']] : []),
  ];
  if (tabs.length === 0) return <Navigate to="/account" replace />;
  if (!tabs.some(([id]) => id === tab)) return <Navigate to={`/admin/${tabs[0][0]}`} replace />;

  return (
    <section lang="en" className="bg-page py-8 sm:py-12 min-h-[70vh]">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-5">
        <h1 className="text-2xl font-semibold text-[#0B3C49]">Hospital admin</h1>
        <nav aria-label="Admin sections" className="flex flex-wrap gap-2">
          {tabs.map(([id, label]) => (
            <NavLink
              key={id}
              to={`/admin/${id}`}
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
          {tab === 'appointments' && <StaffAppointments scope="admin" canRefund={staff} />}
          {tab === 'schedules' && <SchedulesPanel />}
          {tab === 'staff' && <StaffPanel />}
          {tab === 'enquiries' && <EnquiriesPanel />}
          {tab === 'requests' && <RequestsPanel />}
          {tab === 'donors' && <DonorsPanel />}
          {tab === 'settings' && <SettingsPanel />}
          {tab && tab in CONTENT && <ContentEditor key={tab} kind={tab} />}
        </div>
      </div>
    </section>
  );
}
