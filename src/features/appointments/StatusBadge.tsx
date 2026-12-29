import type { AppointmentDto, AppointmentStatus } from '../../services/api';

const TONES: Record<AppointmentStatus, string> = {
  pending_payment: 'bg-[#FEF3C7] text-[#92400E]',
  requested: 'bg-[#FEF3C7] text-[#92400E]',
  confirmed: 'bg-[#D6F0EC] text-[#0B5F59]',
  checked_in: 'bg-[#D6F0EC] text-[#0B3C49]',
  in_consultation: 'bg-[#D6F0EC] text-[#0B3C49]',
  completed: 'bg-[#D5E8E6] text-[#2C4A52]',
  no_show: 'bg-[#FEE4E2] text-[#912018]',
  rejected: 'bg-[#FEE4E2] text-[#912018]',
  cancelled: 'bg-[#FEE4E2] text-[#912018]',
  expired: 'bg-[#D5E8E6] text-[#2C4A52]',
};

/** A cancelled booking that was never paid has nothing to say about payment. */
export const showsPayment = ({ status, payment }: AppointmentDto) =>
  !['cancelled', 'rejected', 'expired'].includes(status) || ['paid', 'refund_due', 'refunded'].includes(payment.status);

export function StatusBadge({ status, label }: { status: AppointmentStatus; label: string }) {
  return (
    <span className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[status]}`}>{label}</span>
  );
}
