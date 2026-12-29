import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1] as const;
export const DISPLAY = 'font-[family-name:var(--font-display)] font-medium tracking-[-0.02em]';
const LABEL = 'text-xs font-medium uppercase tracking-[0.18em]';
export const SMALL = `${LABEL} text-[var(--muted,#45606A)]`;
/** The same label on the dark photo. */
export const SMALL_ON_DARK = `${LABEL} text-[#B9D9D6]`;

/** One hospital colour per row: teal, medical blue, green, cyan. Dark enough to read on the home page background. */
const ACCENTS = ['#0B5F59', '#0A558E', '#116530', '#0B5C74'];
export const accent = (i: number) => `var(--accent-${(i % ACCENTS.length) + 1}, ${ACCENTS[i % ACCENTS.length]})`;

/** Endless moving band. The second copy only fills the gap, so it is hidden from screen readers. */
export function Marquee({ items }: { items: string[] }) {
  // Enough copies to be wider than any screen, even with a few short words.
  const line = Array.from({ length: Math.max(1, Math.ceil(16 / items.length)) }, () => items).flat();
  return (
    <div className={`group overflow-hidden border-y border-[#0B3C49]/12 text-[var(--ink,#0B3C49)]`}>
      <div className="marquee flex w-max py-2.5 sm:py-3 group-hover:[animation-play-state:paused]">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className={`flex shrink-0 items-center text-base sm:text-lg lg:text-xl ${DISPLAY}`}>
            {line.map((item, i) => (
              <li key={i} aria-hidden={i >= items.length} className="flex items-center whitespace-nowrap">
                <span className={i % 2 ? 'text-[var(--strong,#0B5F59)]' : ''}>{item}</span>
                <span aria-hidden="true" className={`mx-4 sm:mx-7 text-[0.6em] text-[#18A999]`}>✦</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

function Word({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/** Each word lights up as the reader scrolls. */
export function WordReveal({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.9', 'end 0.55'] });
  const words = text.split(' ');
  return (
    <p ref={ref} className={className}>
      {still ? text : words.map((word, i) => <Word key={i} word={word} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} />)}
    </p>
  );
}

export const WRAP = 'max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10';

export function HomeSection({ id, number, label, aside, title, outline, children }: {
  id: string;
  number: string;
  label: string;
  aside?: ReactNode;
  title: string;
  /** Last words of the heading, drawn in several colours. */
  outline?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-16">
      <div className={`py-16 lg:py-24 ${WRAP}`}>
        <div className={`flex justify-between gap-6 ${SMALL}`}>
          <p>{number} — {label}</p>
          {aside && <div>{aside}</div>}
        </div>
        <h2 id={`${id}-title`} className={`mt-8 mb-10 lg:mb-14 max-w-[24ch] text-3xl sm:text-4xl lg:text-5xl leading-[1.12] text-[var(--ink,#0B3C49)] ${DISPLAY}`}>
          <Rise>{title} {outline && <span className="color-word">{outline}</span>}</Rise>
        </h2>
        {children}
      </div>
    </section>
  );
}

export function Rise({ children, delay = 0, className, style }: { children: ReactNode; delay?: number; className?: string; style?: { backgroundColor?: string } }) {
  const still = useReducedMotion();
  return (
    <motion.span
      initial={still ? false : { opacity: 0, y: 44 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -50px 0px' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      style={style}
      className={`block ${className ?? ''}`}
    >
      {children}
    </motion.span>
  );
}

const TRACE_SECONDS = 2.6;
const BEAT = 'l14-12 14 12h26l10 12 20-74 22 100 14-38h30l18-18 18 18';
const BEAT_WIDTH = 186;

/** A heartbeat trace that draws itself every time it scrolls into view, from above or below. */
function Trace({ d }: { d: string }) {
  const still = useReducedMotion();
  return (
    <motion.path
      d={d}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={still ? false : { pathLength: 0 }}
      whileInView={{ pathLength: 1, transition: { duration: TRACE_SECONDS, ease: 'easeInOut' } }}
      // Off screen it resets at once, ready to draw again.
      transition={{ duration: 0 }}
    />
  );
}

/** Two beats across the full width of the page. */
export function Heartbeat({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMid slice" className={`block w-full overflow-visible aspect-[10/1] min-h-20 ${className}`}>
      <Trace d={`M0 70H210${BEAT}H630${BEAT}H1200`} />
    </svg>
  );
}

/** Fills whatever width its box has. The beats keep their size; a longer line gets more of them. */
export function HeartbeatFill({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const beats = Math.max(1, Math.round(width / 500));
  const starts = Array.from({ length: beats }, (_, i) => Math.round(((i + 0.5) * width) / beats - BEAT_WIDTH / 2));
  return (
    <div ref={box} aria-hidden="true" className={className}>
      {width > 0 && (
        // The flat part of the line sits in the middle of the box.
        <svg width={width} height={120} className="absolute left-0 top-1/2 -mt-[70px] overflow-visible">
          <Trace d={`M0 70${starts.map((x) => `H${x}${BEAT}`).join('')}H${width}`} />
        </svg>
      )}
    </div>
  );
}

/** Text typed letter by letter once the heartbeat beside it is drawn. It starts again each time it scrolls into view. */
export function TypedAfterHeartbeat({ text, className = '' }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const still = useReducedMotion();
  const inView = useInView(ref);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!inView) {
      setShown(0);
      return;
    }
    if (shown >= text.length) return;
    const timer = setTimeout(() => setShown(shown + 1), shown === 0 ? TRACE_SECONDS * 1000 : 75);
    return () => clearTimeout(timer);
  }, [inView, shown, text]);

  const count = still ? text.length : shown;
  return (
    <p ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      {/* The letters still to come keep their place, so nothing moves while typing. */}
      <span aria-hidden="true">
        {text.slice(0, count)}
        {count > 0 && count < text.length && <span className="absolute ml-0.5 h-[1.2em] w-0.5 bg-[#FF3B3B]" />}
        <span className="invisible">{text.slice(count)}</span>
      </span>
    </p>
  );
}

/** List row whose dividing line draws itself in. */
export function Line() {
  const still = useReducedMotion();
  return (
    <motion.span
      aria-hidden="true"
      initial={still ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 1.1, ease: EASE }}
      className="block h-px origin-left bg-[var(--line,#0B3C4926)]"
    />
  );
}
