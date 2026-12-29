import type { LocalizedText, NullableLocalizedText } from '../services/api';

/** Stored text keeps an unused `te` field; the site shows the English one. */
export function pickLocalized(value: LocalizedText | NullableLocalizedText | null | undefined): string | null {
  return value?.en?.trim() ? value.en : null;
}

export function formatPaiseToInr(paise: number | null | undefined): string | null {
  if (typeof paise !== 'number' || Number.isNaN(paise)) return null;
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatKolkataDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Today's date at the hospital (IST), or a number of days later, as YYYY-MM-DD. */
export function hospitalDate(offsetDays = 0): string {
  return new Date(Date.now() + (5.5 * 60 * 60 + offsetDays * 86_400) * 1000).toISOString().slice(0, 10);
}

/** Formats a stored "HH:MM" time for display. */
export function formatTime(time: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(`1970-01-01T${time}:00Z`));
}

const INDIAN_MOBILE = /^(?:91|0)?[6-9]\d{9}$/;

export function isValidPhone(value: string): boolean {
  if (!/^\+?[0-9\-\s()]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, '');
  return value.startsWith('+') && !digits.startsWith('91')
    ? /^[1-9]\d{7,14}$/.test(digits)
    : INDIAN_MOBILE.test(digits);
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ''}${words[words.length - 1][0] ?? ''}`.toUpperCase();
}
