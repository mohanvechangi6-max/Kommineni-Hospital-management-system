import { useId, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, X } from 'lucide-react';

interface CallLinkProps {
  number: string;
  className?: string;
  children: ReactNode;
}

/**
 * Phones dial straight away. Computers usually have no calling app, so a tel: link there does
 * nothing visible; they get a dialog with the number to dial instead.
 */
export function CallLink({ number, className, children }: CallLinkProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const href = `tel:${number.replace(/[\s()-]/g, '')}`;

  const handleClick = (e: MouseEvent) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    setCopied(false);
    dialogRef.current?.showModal();
  };

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(number);
      setCopied(true);
    } catch {
      // Clipboard blocked: the number is on screen and selectable.
    }
  };

  return (
    <>
      <a href={href} onClick={handleClick} className={className}>
        {children}
      </a>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-[420px] rounded-lg bg-white p-0 text-left whitespace-normal text-[#0B3C49] shadow-xl backdrop:bg-[#0B3C49]/70"
      >
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-lg font-semibold">
              {t('call.title')}
            </h2>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={t('call.close')}
              className="-mt-2 -mr-2 w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-md text-[#45606A] hover:bg-page cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <p className="rounded-lg bg-[#FEF2F2] py-5 text-center text-5xl font-bold tabular-nums text-[#B42318] select-all">
            {number}
          </p>
          <p className="text-[15px] font-normal leading-relaxed text-[#45606A]">{t('call.body')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={href}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-md bg-[#B42318] hover:bg-[#912018] text-white text-sm font-semibold transition-colors"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('call.fromComputer')}</span>
            </a>
            <button
              type="button"
              onClick={() => void copyNumber()}
              className="min-h-[44px] px-4 py-2 rounded-md border border-[#0B3C49]/25 text-[#0B3C49] hover:bg-page text-sm font-semibold transition-colors cursor-pointer"
            >
              <span aria-live="polite">{copied ? t('call.copied') : t('call.copy')}</span>
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
