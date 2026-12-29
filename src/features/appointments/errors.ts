import { ApiClientError } from '../../services/api';

const ERROR_KEYS: Record<string, string> = {
  SLOT_TAKEN: 'booking.errors.slotTaken',
  SLOT_UNAVAILABLE: 'booking.errors.slotTaken',
  DOCTOR_NOT_FOUND: 'booking.errors.doctorUnavailable',
  CONSULTATION_TYPE_UNAVAILABLE: 'booking.errors.typeUnavailable',
  BOOKING_LIMIT: 'booking.errors.limit',
  VALIDATION_ERROR: 'booking.errors.checkDetails',
  SIGN_IN_REQUIRED: 'booking.signInBody',
  CANNOT_CANCEL: 'booking.errors.cannotCancel',
  CANNOT_RESCHEDULE: 'booking.errors.cannotReschedule',
  ONLINE_PAYMENT_UNAVAILABLE: 'booking.errors.paymentUnavailable',
  PAYMENT_GATEWAY_ERROR: 'booking.errors.paymentUnavailable',
  PAYMENT_NOT_PENDING: 'booking.errors.paymentClosed',
  PAYMENT_NOT_VERIFIED: 'booking.errors.paymentNotVerified',
  PAYMENT_NOT_CAPTURED: 'booking.errors.paymentNotVerified',
  INVALID_FILE: 'booking.errors.file',
  RATE_LIMITED: 'auth.errors.rateLimited',
};

/** Translation key for a failed appointment request. */
export function appointmentErrorKey(err: unknown): string {
  return (err instanceof ApiClientError && ERROR_KEYS[err.code]) || 'auth.errors.generic';
}
