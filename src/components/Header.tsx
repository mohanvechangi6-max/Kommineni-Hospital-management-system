import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Camera, LogOut, Menu, UserRound, X } from 'lucide-react';
import { NotificationBell } from './NotificationBell';
import { BrandMark } from './BrandMark';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
  { to: '/', key: 'nav.home' },
  { to: '/services', key: 'nav.services' },
  { to: '/facilities', key: 'nav.facilities' },
  { to: '/contact', key: 'nav.contact' },
] as const;

const DRAWER_BUTTON =
  'inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-full border border-[#0B3C49]/25 text-[#0B3C49] hover:bg-page text-sm font-medium text-center transition-colors cursor-pointer';

export function Header() {
  const { t } = useTranslation();
  const { user, isLoading: authLoading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      data-clear={(atTop && !mobileOpen) || undefined}
      className="site-header sticky top-0 z-40 bg-[#06333A] shadow-[0_2px_16px_rgba(11,60,73,0.2)] transition-[background-color,box-shadow] duration-300"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-50 focus:bg-[#0F766E] focus:text-white focus:px-4 focus:py-2 focus:rounded-md text-sm font-medium"
      >
        {t('brand.skipToContent')}
      </a>

      <div className="on-dark w-full px-3 sm:px-4 h-16 lg:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        <Link
          to="/"
          className="inline-flex items-center min-w-0 shrink-0 rounded-md focus-visible:outline-2"
          aria-label={t('brand.name')}
        >
          <BrandMark compact inverted />
        </Link>

        <nav
          aria-label={t('nav.mainNavigation')}
          className="hidden lg:flex items-center gap-8 text-[15px] font-medium text-white"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className="group relative py-2 whitespace-nowrap shrink-0 hover:text-[#8CE3DA] transition-colors"
            >
              {({ isActive }) => (
                <>
                  {t(item.key)}
                  {isActive ? (
                    <motion.span layoutId="nav-underline" className="absolute inset-x-0 bottom-0.5 h-0.5 rounded-full bg-[#8CE3DA]" />
                  ) : (
                    <span className="absolute inset-x-0 bottom-0.5 h-0.5 rounded-full bg-white/60 origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1 min-[390px]:gap-2 sm:gap-3 shrink-0">
          {/* Hidden until the session check finishes, so signed-in users never see "Sign in" flash */}
          <div className={`hidden sm:flex items-center gap-1 shrink-0 ${authLoading ? 'invisible' : ''}`}>
            {user ? (
              <>
                <Link
                  to="/account"
                  title={user.fullName}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-2 py-2 text-sm font-medium text-white hover:text-[#8CE3DA] transition-colors"
                >
                  {user.photoUrl ? (
                    <img src={user.photoUrl} alt="" width={28} height={28} className="w-7 h-7 shrink-0 rounded-full object-cover" />
                  ) : (
                    <UserRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="max-w-[90px] truncate ">{user.fullName}</span>
                </Link>
                <Link
                  to="/account"
                  state={{ camera: true }}
                  title={t('auth.photo.take')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full text-white hover:bg-white/15 transition-colors"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">{t('auth.photo.take')}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  title={t('nav.signOut')}
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">{t('nav.signOut')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/sign-in"
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full border border-white/70 text-sm font-medium text-white hover:bg-white hover:text-[#0B3C49] whitespace-nowrap transition-colors"
              >
                <UserRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                {t('nav.signIn')}
              </Link>
            )}
          </div>

          {user && <NotificationBell user={user} />}

          {!user && !authLoading && (
          <Link
            to="/register"
            className="hidden sm:inline-flex items-center min-h-[42px] px-5 py-2 rounded-full bg-[#8CE3DA] hover:bg-white text-[#0B3C49] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            {t('nav.register')}
          </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-white/60 text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          id="mobile-navigation-drawer"
          className="lg:hidden max-h-[calc(100svh-64px)] overflow-y-auto border-t border-[#D5E8E6] bg-white px-4 py-5 space-y-4 shadow-sm"
        >
          <nav aria-label={t('nav.mainNavigation')} className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center min-h-[44px] px-3 py-2.5 rounded-md text-base font-medium hover:bg-page transition-colors ${isActive ? 'bg-[#D6F0EC] text-[#0B5F59]' : 'text-[#0B3C49]'}`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#D5E8E6] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/book-appointment"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-full bg-[#0F766E] hover:bg-[#0B5F59] text-white text-sm font-medium text-center transition-colors"
            >
              {t('nav.bookAppointment')}
            </Link>
            {user ? (
              <>
                <Link to="/account" className={DRAWER_BUTTON}>
                  {t('nav.account')}
                </Link>
                <button
                  type="button"
                  onClick={() => logout.mutate()}
                  disabled={logout.isPending}
                  className={DRAWER_BUTTON}
                >
                  {t('nav.signOut')}
                </button>
              </>
            ) : (
              <>
                <Link to="/sign-in" className={DRAWER_BUTTON}>
                  {t('nav.signIn')}
                </Link>
                <Link to="/register" className={DRAWER_BUTTON}>
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </motion.div>
      )}
    </header>
  );
}
