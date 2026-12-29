import { Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut } from 'lucide-react';
import { AuthAlert, AuthCard } from '../features/auth/AuthCard';
import { ProfilePhoto } from '../features/auth/ProfilePhoto';
import { MyAppointments } from '../features/appointments/MyAppointments';
import { useAuth } from '../hooks/useAuth';

export function AccountPage() {
  const { t } = useTranslation();
  const { user, isLoading, logout } = useAuth();

  if (isLoading) return <div className="min-h-[50vh] bg-page" aria-busy="true" />;
  if (!user) return <Navigate to="/sign-in" state={{ from: '/account' }} replace />;

  const rows = [
    [t('contact.fullNameLabel'), user.fullName],
    [t('auth.phoneLabel'), user.phone],
    [t('auth.account.email'), user.email ?? t('auth.account.notProvided')],
    [
      t('auth.account.memberSince'),
      new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'long',
        timeZone: 'Asia/Kolkata',
      }).format(new Date(user.createdAt)),
    ],
  ];

  return (
    <AuthCard
      title={t('auth.account.welcome', { name: user.fullName, interpolation: { escapeValue: false } })}
      subtitle={t('auth.account.subtitle')}
    >
      <ProfilePhoto user={user} />
      {Object.values(user.adminAreas).some(Boolean) && (
        <Link
          to="/admin"
          className="flex items-center justify-center min-h-[46px] px-5 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] text-white text-[15px] font-medium transition-colors"
        >
          {t('auth.account.openAdmin')}
        </Link>
      )}
      {user.role === 'doctor' && (
        <Link
          to="/doctor"
          className="flex items-center justify-center min-h-[46px] px-5 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] text-white text-[15px] font-medium transition-colors"
        >
          {t('auth.account.openDoctor')}
        </Link>
      )}
      <MyAppointments />
      <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
        {([['/queue', 'queue.sectionLabel'], ['/health-locker', 'locker.title'], ['/reminders', 'reminders.title'], ['/second-opinion', 'opinion.title'], ['/blood-donation', 'blood.title']] as const).map(([to, key]) => (
          <Link key={to} to={to} className="flex items-center min-h-[48px] px-4 rounded-xl border border-[#B3CECB] text-sm font-semibold text-[#0B3C49] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors">{t(key)}</Link>
        ))}
      </div>
      <dl className="divide-y divide-[#D5E8E6] border-y border-[#D5E8E6]">
        {rows.map(([label, value]) => (
          <div key={label} className="py-3">
            <dt className="text-xs font-medium text-[#45606A]">{label}</dt>
            <dd className="mt-1 text-base text-[#0B3C49] break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <AuthAlert message={logout.isError ? t('auth.errors.generic') : null} />
      <button
        type="button"
        onClick={() => logout.mutate()}
        disabled={logout.isPending}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md border border-[#0B3C49]/25 text-[#0B3C49] hover:bg-page disabled:opacity-60 text-sm font-medium transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('nav.signOut')}</span>
      </button>
    </AuthCard>
  );
}
