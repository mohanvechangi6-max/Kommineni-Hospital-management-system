import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export const PRIMARY =
  'inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] disabled:opacity-50 text-white text-[15px] font-medium transition-colors cursor-pointer disabled:cursor-default';
export const SECONDARY =
  'inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-md border border-[#0B3C49]/25 bg-white text-[#0B3C49] hover:bg-page text-[15px] font-medium transition-colors cursor-pointer';

export function StepHeading({ title, body }: { title: string; body?: string }) {
  return (
    <div className="space-y-1">
      <h2 className="text-xl font-semibold text-[#0B3C49]">{title}</h2>
      {body && <p className="text-[15px] text-[#45606A]">{body}</p>}
    </div>
  );
}

export function StepActions({ onBack, children }: { onBack?: () => void; children?: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-3 pt-2">
      {onBack ? (
        <button type="button" onClick={onBack} className={SECONDARY}>
          {t('booking.back')}
        </button>
      ) : (
        <span />
      )}
      {children}
    </div>
  );
}

/** A labelled group of large radio buttons. */
export function ChoiceGroup<T extends string>({
  legend,
  name,
  value,
  options,
  error,
  onChange,
}: {
  legend: string;
  name: string;
  value: T | '';
  options: { value: T; label: string; hint?: string; disabled?: boolean }[];
  error?: string;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-1.5 text-sm font-medium text-[#0B3C49]">{legend}</legend>
      <div className="flex flex-col sm:flex-row gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex-1 flex items-start gap-3 rounded-md border p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0F766E] ${
              o.disabled
                ? 'border-[#D5E8E6] bg-page'
                : value === o.value
                  ? 'border-[#0F766E] bg-page cursor-pointer'
                  : 'border-[#B3CECB] hover:border-[#0F766E] cursor-pointer'
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              onChange={() => onChange(o.value)}
              className="mt-1 w-4 h-4 accent-[#0F766E] shrink-0"
            />
            <span>
              <span className={`block text-[15px] font-medium ${o.disabled ? 'text-[#45606A]' : 'text-[#0B3C49]'}`}>{o.label}</span>
              {o.hint && <span className="block text-xs text-[#45606A]">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <p id={`${name}-error`} className="mt-1.5 text-xs text-[#B42318]">{error}</p>}
    </fieldset>
  );
}
