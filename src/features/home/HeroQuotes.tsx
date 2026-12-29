import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE } from './motion';

const COLOURS = ['#8CE3DA', '#FFD166', '#FFB3A7', '#A9D6FF', '#CDEB8B'];
const SHOW_MS = 5000;

/** Short quotes that take turns, each in its own colour and word by word. Pointing at one holds it. */
export function HeroQuotes({ start }: { start: number }) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const quotes = t('hero.quotes', { returnObjects: true }) as string[];
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [ready, setReady] = useState(false);

  // The first quote waits for the welcome title.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), still ? 0 : (start + 0.9) * 1000);
    return () => clearTimeout(timer);
  }, [start, still]);

  useEffect(() => {
    if (!ready || still || held) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % quotes.length), SHOW_MS);
    return () => clearTimeout(timer);
  }, [ready, still, held, index, quotes.length]);

  return (
    <div onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} className="grid font-[family-name:var(--font-welcome)] italic text-xl sm:text-2xl leading-snug">
      <ul className="sr-only">{quotes.map((quote) => <li key={quote}>{quote}</li>)}</ul>
      {/* Invisible copies keep the space of the longest quote, so nothing below moves. */}
      {quotes.map((quote) => <span key={quote} aria-hidden="true" className="invisible [grid-area:1/1]">“{quote}”</span>)}
      <AnimatePresence mode="wait">
        {ready && (
          <motion.p
            key={index}
            aria-hidden="true"
            data-quote={index}
            style={{ color: COLOURS[index % COLOURS.length] }}
            className="[grid-area:1/1]"
            initial={still ? false : 'hidden'}
            animate="shown"
            exit={{ opacity: 0, y: -10, filter: 'blur(6px)', transition: { duration: 0.5, ease: EASE } }}
            variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.09 } } }}
          >
            {`“${quotes[index]}”`.split(' ').map((word, i) => (
              <span key={i}>
                <motion.span
                  className="inline-block"
                  variants={{ hidden: { opacity: 0, y: 14, filter: 'blur(6px)' }, shown: { opacity: 1, y: 0, filter: 'blur(0px)' } }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  {word}
                </motion.span>{' '}
              </span>
            ))}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
