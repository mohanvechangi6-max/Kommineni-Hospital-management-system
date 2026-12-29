import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { MessageCircleQuestion, Send, X } from 'lucide-react';
import { useHomepage } from '../../hooks/useHomepage';
import type { HospitalSettingsDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';

const QUESTIONS = [
  { key: 'emergency', words: 'emergency ambulance accident urgent 112', to: '/emergency' },
  { key: 'timings', words: 'time timing timings open hours opd close', to: '/doctors' },
  { key: 'book', words: 'book booking appointment cancel reschedule slot', to: '/book-appointment' },
  { key: 'departments', words: 'department departments speciality specialist treat', to: '/departments' },
  { key: 'location', words: 'location address where reach map direction directions', to: '/contact' },
  { key: 'which', words: 'pain fever symptom problem which doctor sick cough headache', to: '/assistant' },
  { key: 'reports', words: 'report reports lab prescription result discharge', to: '/health-locker' },
  { key: 'insurance', words: 'insurance cashless policy claim', to: '/patient-info' },
  { key: 'packages', words: 'package packages checkup price cost', to: '/packages' },
] as const;
type QuestionKey = (typeof QUESTIONS)[number]['key'];

function match(text: string): QuestionKey | null {
  const words: string[] = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const score = (q: (typeof QUESTIONS)[number]) => q.words.split(' ').filter((w) => words.includes(w)).length;
  // Emergency comes first in the list, so it wins a tie.
  const best = [...QUESTIONS].sort((a, b) => score(b) - score(a))[0];
  return score(best) ? best.key : null;
}

function Panel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus(), []);
  return (
    <div
      ref={box}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="fixed z-40 inset-x-3 bottom-20 sm:left-auto sm:right-5 sm:w-[380px] max-h-[70svh] flex flex-col rounded-2xl border border-[#B3CECB] bg-white shadow-2xl outline-none"
    >
      <div className="flex items-center justify-between gap-3 rounded-t-2xl bg-[#0F766E] pl-5 pr-2 py-2 text-white">
        <h2 className="font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label={t('call.close')} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"><X className="w-5 h-5" /></button>
      </div>
      {children}
    </div>
  );
}

export function HelpWidgets() {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [pathname, hash]);
  if (/^\/(admin|doctor)(\/|$)/.test(pathname)) return null;
  const close = () => {
    button.current?.focus();
    setOpen(false);
  };
  const round = 'w-13 h-13 rounded-full flex items-center justify-center text-white shadow-lg border-2 border-white cursor-pointer transition-colors';
  return (
    <>
      <div className="fixed z-30 right-3 sm:right-5 bottom-3 sm:bottom-5">
        <button ref={button} type="button" aria-expanded={open} aria-label={t('faq.title')} title={t('faq.title')} onClick={() => setOpen(!open)} className={`${round} bg-[#0F766E] hover:bg-[#0B5F59]`}>
          <MessageCircleQuestion className="w-6 h-6" aria-hidden="true" />
        </button>
      </div>
      {open && <Panel title={t('faq.title')} onClose={close}><Ask /></Panel>}
    </>
  );
}

function answer(key: QuestionKey, settings: HospitalSettingsDto | undefined, t: TFunction): string {
  const soon = t('faq.unpublished');
  if (key === 'emergency') return [t('faq.answers.emergency'), settings?.emergencyPhone && t('faq.hospitalLine', { number: settings.emergencyPhone })].filter(Boolean).join(' ');
  if (key === 'timings') return pickLocalized(settings?.opdHours) ?? `${soon} ${t('faq.answers.timings')}`;
  if (key === 'location') return pickLocalized(settings?.address) ?? soon;
  if (key === 'insurance') return pickLocalized(settings?.insuranceInfo) ?? soon;
  return t(`faq.answers.${key}`);
}

/** Answers come from fixed wording and the hospital's saved details. Nothing typed here leaves the browser. */
function Ask() {
  const { t } = useTranslation();
  const { data } = useHomepage();
  const [text, setText] = useState('');
  const [log, setLog] = useState<{ q: string; key: QuestionKey | null }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.length) end.current?.scrollIntoView({ block: 'nearest' });
  }, [log]);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    setLog((l) => [...l, { q, key: match(q) }]);
    setText('');
  };
  return (
    <>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-[15px]">
        <p className="text-[#45606A]">{t('faq.intro')}</p>
        <div aria-live="polite" className="space-y-3">
          {log.map(({ q, key }, i) => (
            <div key={i} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-[#0F766E] px-4 py-2 text-white break-words">{q}</p>
              <div className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-page px-4 py-2.5 text-[#0B3C49] space-y-1">
                <p className="whitespace-pre-line">{key ? answer(key, data?.settings, t) : t('faq.unknown')}</p>
                <Link to={key ? QUESTIONS.find((x) => x.key === key)!.to : '/contact'} className="inline-block py-1 font-semibold text-[#0F766E] hover:underline">
                  {key ? t(`faq.links.${key}`) : t('nav.contact')}
                </Link>
              </div>
            </div>
          ))}
        </div>
        <div ref={end} className="flex flex-wrap gap-2">
          {QUESTIONS.map(({ key }) => (
            <button key={key} type="button" onClick={() => setLog((l) => [...l, { q: t(`faq.questions.${key}`), key }])} className="min-h-[38px] px-3.5 rounded-full border border-[#B3CECB] text-sm font-medium text-[#0B3C49] hover:border-[#0F766E] hover:text-[#0F766E] cursor-pointer">
              {t(`faq.questions.${key}`)}
            </button>
          ))}
        </div>
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-[#D5E8E6] p-3">
        <input value={text} maxLength={200} onChange={(e) => setText(e.target.value)} aria-label={t('faq.placeholder')} placeholder={t('faq.placeholder')} className="flex-1 min-w-0 min-h-[44px] px-4 rounded-full border border-[#B3CECB] text-[15px]" />
        <button type="submit" aria-label={t('faq.send')} className="w-11 h-11 shrink-0 rounded-full bg-[#0F766E] hover:bg-[#0B5F59] text-white flex items-center justify-center cursor-pointer"><Send className="w-4 h-4" /></button>
      </form>
    </>
  );
}
