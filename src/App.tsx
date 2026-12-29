import { lazy, Suspense, type ComponentType } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/HomePage';
import { EmergencySection } from './features/care/EmergencySection';
import { NoticePage } from './pages/NoticePage';
import { SignInPage } from './pages/SignInPage';
import { RegisterPage } from './pages/RegisterPage';
import { DepartmentPage } from './pages/DepartmentPage';
import { ToastProvider } from './components/Toast';
import { ArticlePage, DoctorProfilePage, SitePage, WithContent, type SiteTopic } from './pages/SitePages';
import { AccountPage } from './pages/AccountPage';

// Loaded only when opened, so the homepage stays light.
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const DoctorPage = lazy(() => import('./pages/DoctorPage').then((m) => ({ default: m.DoctorPage })));
const BookingPage = lazy(() => import('./pages/BookingPage').then((m) => ({ default: m.BookingPage })));

const care = (name: 'HealthLockerPage' | 'RemindersPage' | 'BloodDonationPage' | 'SecondOpinionPage') =>
  lazy(() => import('./pages/CarePages').then((m) => ({ default: m[name] as ComponentType<{ initialKind?: string }> })));
const HealthLockerPage = care('HealthLockerPage');
const RemindersPage = care('RemindersPage');
const BloodDonationPage = care('BloodDonationPage');
const SecondOpinionPage = care('SecondOpinionPage');

const TOPICS: SiteTopic[] = ['assistant', 'queue', 'events', 'about', 'departments', 'doctors', 'services', 'facilities', 'packages', 'articles', 'gallery', 'patient-info', 'contact'];

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <ToastProvider>
              <PublicLayout>
              <Suspense fallback={<div className="min-h-[70vh] bg-page" aria-busy="true" />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route
                  path="/book-appointment"
                  element={<BookingPage />}
                />
                {TOPICS.map((topic) => (
                  <Route key={topic} path={`/${topic}`} element={<SitePage topic={topic} />} />
                ))}
                <Route path="/doctors/:slug" element={<DoctorProfilePage />} />
                <Route path="/articles/:slug" element={<ArticlePage />} />
                <Route path="/lab-reports" element={<HealthLockerPage initialKind="lab_report" />} />
                <Route path="/health-locker" element={<HealthLockerPage />} />
                <Route path="/reminders" element={<RemindersPage />} />
                <Route path="/blood-donation" element={<BloodDonationPage />} />
                <Route path="/second-opinion" element={<SecondOpinionPage />} />
                <Route path="/departments/:slug" element={<DepartmentPage />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin/:tab?" element={<AdminPage />} />
                <Route path="/doctor/:tab?" element={<DoctorPage />} />
                <Route
                  path="/emergency"
                  element={<WithContent>{(data) => <EmergencySection settings={data.settings} />}</WithContent>}
                />
                <Route path="/legal" element={<NoticePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
              </PublicLayout>
            </ToastProvider>
          </BrowserRouter>
        </MotionConfig>
    </QueryClientProvider>
  );
}
