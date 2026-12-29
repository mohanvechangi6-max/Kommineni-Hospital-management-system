import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '../../components/Toast';
import { ApiClientError, apiFetch, type AppointmentDto } from '../../services/api';

const INPUT = 'w-full px-3.5 py-2.5 rounded-xl border border-[#B3CECB] text-base text-[#0B3C49]';

export function FeedbackForm({ appointment }: { appointment: AppointmentDto }) {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const send = useMutation({
    mutationFn: (body: object) => apiFetch(`/api/v1/me/appointments/${appointment._id}/feedback`, { method: 'POST', body: JSON.stringify(body) }),
    onSuccess: () => toast(t('feedback.sent')),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['my-appointments'] }),
  });
  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="min-h-[36px] text-sm font-semibold text-[#0F766E] hover:underline cursor-pointer">{t('feedback.open')}</button>;
  }
  return (
    <form
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        send.mutate({ ...Object.fromEntries(new FormData(e.currentTarget)), consentAcknowledged: true });
      }}
      className="rounded-xl bg-page p-4 space-y-3 text-sm text-[#0B3C49]"
    >
      <label className="block space-y-1 font-medium"><span>{t('feedback.name')}</span><input name="displayName" required minLength={2} maxLength={80} className={`${INPUT} bg-white`} /></label>
      <label className="block space-y-1 font-medium"><span>{t('feedback.quote')}</span><textarea name="quote" required minLength={10} maxLength={1500} rows={4} className={`${INPUT} bg-white`} /></label>
      <label className="flex items-start gap-3"><input type="checkbox" required className="mt-0.5 w-5 h-5 shrink-0 accent-[#0F766E]" />{t('feedback.consent')}</label>
      {send.error && <p role="alert" className="text-[#B42318]">{send.error instanceof ApiClientError ? send.error.message : t('states.errorBody')}</p>}
      <div className="flex gap-5">
        <button type="submit" disabled={send.isPending} className="min-h-[42px] px-4 rounded-md bg-[#0F766E] text-white font-medium cursor-pointer disabled:opacity-60">{t('feedback.send')}</button>
        <button type="button" onClick={() => setOpen(false)} className="font-semibold text-[#45606A] hover:underline cursor-pointer">{t('booking.back')}</button>
      </div>
    </form>
  );
}
