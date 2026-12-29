import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bell } from 'lucide-react';
import { fetchNotifications, markNotificationsRead, type AuthUserDto, type NotificationDto } from '../services/api';
import { formatKolkataDate, formatTime } from '../utils/format';

export function NotificationBell({ user }: { user: AuthUserDto }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { data, isError } = useQuery({
    queryKey: ['notifications', user.id],
    queryFn: fetchNotifications,
    refetchInterval: 60_000,
  });
  const markRead = useMutation({
    mutationFn: markNotificationsRead,
    onSuccess: () =>
      queryClient.setQueryData(['notifications', user.id], (old: typeof data) => old && { ...old, unread: 0 }),
  });

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const unread = data?.unread ?? 0;
  const link = ({ type, referenceId }: NotificationDto) =>
    type === 'medicine'
      ? '/reminders'
      : type === 'document'
        ? '/health-locker'
        : type === 'follow_up'
          ? '/account'
          : user.adminAreas.desk
      ? `/admin/appointments?q=${referenceId}`
      : user.role === 'doctor'
        ? `/doctor/appointments?q=${referenceId}`
        : '/account';

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${t('notifications.title')}${unread ? ` (${t('notifications.unread', { count: unread })})` : ''}`}
        onClick={() => {
          setOpen(!open);
          if (!open && unread) markRead.mutate();
        }}
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-full text-white hover:bg-white/15 cursor-pointer"
      >
        <Bell className="w-5 h-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B42318] text-white text-[11px] leading-[18px] font-semibold text-center tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="fixed inset-x-3 top-[68px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[360px] rounded-lg border border-[#D5E8E6] bg-white shadow-lg">
          <p className="px-4 py-3 border-b border-[#D5E8E6] font-semibold text-[#0B3C49]">{t('notifications.title')}</p>
          {isError ? (
            <p className="p-4 text-sm text-[#B42318]">{t('states.errorBody')}</p>
          ) : !data?.items.length ? (
            <p className="p-4 text-sm text-[#45606A]">{t('notifications.empty')}</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto divide-y divide-[#D5E8E6]">
              {data.items.map((n) => (
                <li key={n._id}>
                  <Link
                    to={link(n)}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-3 text-sm hover:bg-page ${n.readAt ? '' : 'bg-[#D6F0EC]/40'}`}
                  >
                    <span className="block font-medium text-[#0B3C49]">
                      {t(`notifications.types.${n.type}`)}
                      {n.type === 'status_changed' && `: ${t(`booking.status.${n.status}`)}`}
                    </span>
                    <span className="block text-[#45606A]">
                      {n.text || n.patientName} · {formatKolkataDate(n.date)}{n.time && `, ${formatTime(n.time)}`}
                    </span>
                    <span className="block text-xs text-[#45606A]">{n.referenceId}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
