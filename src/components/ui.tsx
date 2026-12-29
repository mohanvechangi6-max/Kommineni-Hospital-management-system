import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { TONES, type ToneName } from '../utils/tones';
import { Reveal } from './Reveal';

const BASE =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold text-center transition duration-200 cursor-pointer';
export const BTN_PRIMARY = `${BASE} bg-[#0F766E] hover:bg-[#0B5F59] text-white`;
export const BTN_OUTLINE = `${BASE} border border-[#0B3C49]/30 bg-white text-[#0B3C49] hover:border-[#0F766E] hover:text-[#0F766E]`;
/** Card without a background, for cards that bring their own tint. */
export const CARD_SHAPE =
  'rounded-2xl border transition duration-300 hover:shadow-[0_16px_36px_rgba(11,60,73,0.12)] motion-safe:hover:-translate-y-1';
export const CARD = `bg-white ${CARD_SHAPE}`;
export const FIELD =
  'w-full min-h-[46px] pl-10 pr-4 py-2 rounded-full border border-[#B3CECB] bg-white text-sm text-[#0B3C49] placeholder:text-[#5A727A]';

export function Section({
  id,
  label,
  title,
  subtitle,
  tone = 'blue',
  page = false,
  action,
  children,
}: {
  id: string;
  label: string;
  title: string;
  subtitle?: string;
  tone?: ToneName;
  /** On its own page the section title is the page heading. */
  page?: boolean;
  action?: { to: string; label: string } | false;
  children: ReactNode;
}) {
  const color = TONES[tone];
  const Heading = page ? 'h1' : 'h2';
  return (
    <section id={id} className="scroll-mt-20">
      <div className={`max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 ${page ? 'py-10 lg:py-14 min-h-[60vh]' : 'py-16 lg:py-24'}`}>
        <Reveal className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div className="space-y-3 max-w-2xl">
            <p className={`flex items-center gap-2.5 text-sm font-semibold ${color.text}`}>
              <span aria-hidden="true" className={`h-1 w-7 rounded-full ${color.bar}`} />
              {label}
            </p>
            <Heading className="text-[1.75rem] sm:text-[2.25rem] font-semibold leading-[1.2] text-[#0B3C49]">{title}</Heading>
            {subtitle && <p className="text-base text-[#45606A]">{subtitle}</p>}
          </div>
          {action && (
            <Link to={action.to} className={`${BTN_OUTLINE} group shrink-0 self-start sm:self-auto`}>
              {action.label}
              <ArrowRight className="w-4 h-4 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          )}
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export function Notice({ title, body }: { title: string; body?: string }) {
  return (
    <div className="rounded-2xl border border-[#D5E8E6] bg-white p-8 max-w-xl">
      <h3 className="text-lg font-semibold text-[#0B3C49]">{title}</h3>
      {body && <p className="mt-2 text-sm text-[#45606A]">{body}</p>}
    </div>
  );
}

export function PendingBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-full border border-dashed border-[#5A727A] px-2.5 py-0.5 text-xs font-medium text-[#45606A]">
      {children}
    </span>
  );
}

export function FilterChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [value: string, text: string][];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`min-h-[40px] px-4 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
            value === id ? 'bg-[#0F766E] border-[#0F766E] text-white' : 'bg-white border-[#B3CECB] text-[#0B3C49] hover:border-[#0F766E]'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
