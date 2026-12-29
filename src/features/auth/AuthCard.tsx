import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';
import { ApiClientError } from '../../services/api';

export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="bg-page py-10 sm:py-16">
      <div className="max-w-[520px] mx-auto px-4 sm:px-6">
        <div className="rounded-lg border border-[#D5E8E6] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-[1.75rem] font-semibold leading-tight text-[#0B3C49]">{title}</h1>
            <p className="text-[15px] leading-[1.6] text-[#45606A]">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
}

export function AuthField({ id, label, error, hint, type, ...input }: AuthFieldProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[#0B3C49] mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-md border text-base text-[#0B3C49] placeholder:text-[#5A727A] ${
            error ? 'border-[#B42318]' : 'border-[#B3CECB]'
          } ${isPassword ? 'pr-12' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
            className="absolute inset-y-0 right-0 w-12 inline-flex items-center justify-center text-[#45606A] hover:text-[#0B3C49] cursor-pointer"
          >
            {visible ? (
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Eye className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${error ? 'text-[#B42318]' : 'text-[#45606A]'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function AuthAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-md border border-[#B42318]/35 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B42318]">
      {message}
    </div>
  );
}

export function AuthSubmit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] disabled:opacity-60 text-white text-[15px] font-medium transition-colors cursor-pointer"
    >
      {children}
    </button>
  );
}

const ERROR_KEYS: Record<string, string> = {
  INVALID_CREDENTIALS: 'auth.errors.invalidCredentials',
  ACCOUNT_DISABLED: 'auth.errors.accountDisabled',
  PHONE_TAKEN: 'auth.errors.phoneTaken',
  EMAIL_TAKEN: 'auth.errors.emailTaken',
  RATE_LIMITED: 'auth.errors.rateLimited',
};

/** Translation key for a failed auth request. */
export function authErrorKey(err: unknown): string {
  return (err instanceof ApiClientError && ERROR_KEYS[err.code]) || 'auth.errors.generic';
}
