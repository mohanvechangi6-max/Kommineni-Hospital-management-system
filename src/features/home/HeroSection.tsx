import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HeroQuotes } from './HeroQuotes';
import { EASE, Heartbeat, HeartbeatFill, SMALL_ON_DARK, TypedAfterHeartbeat } from './motion';

const IMAGE = '/src/assets/images/hero_hospital_exterior_telugu_sign';
/** Colours along the top edge of the photo. */
const SKY = 'linear-gradient(to right, #a0ccfb, #6db5fb, #4ca5fb, #5aadfc, #5caffc, #4fa8fb, #4da6fc)';
const PILL = 'inline-flex items-center justify-center gap-2 min-h-[50px] px-6 rounded-full text-[15px] font-semibold whitespace-nowrap transition-colors';

/** A brighter red than on the page below, so it shows on the dark photo. */
const PULSE = 'text-[#FF3B3B]';

const DOCTOR = 'font-[family-name:var(--font-welcome)] font-semibold whitespace-nowrap text-white';

const LINES = [
  ['home.welcome.greeting', 'text-[0.46em] leading-[1.3] text-[#8CE3DA]'],
  ['home.welcome.name', 'text-[#FFFFFF]'],
  ['home.welcome.place', 'text-[#FFFFFF]'],
] as const;

/** The greeting appears letter by letter, line after line. Screen readers get one plain sentence. */
function WelcomeTitle({ start }: { start: number }) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const lines = LINES.map(([key, look]) => ({ text: t(key), look }));
  let shown = 0;
  return (
    <h1 className="font-[family-name:var(--font-welcome)] font-semibold tracking-[-0.01em] leading-[1.02] text-[12vw] sm:text-[9vw] xl:text-[min(6vw,10svh)]">
      <span className="sr-only">{lines.map((line) => line.text).join(' ')}</span>
      {lines.map(({ text, look }) => (
        <span key={text} aria-hidden="true" className={`block whitespace-pre ${look}`}>
          {[...text].map((letter, i) => (
            <motion.span
              key={i}
              initial={still ? false : { opacity: 0, y: '0.35em', filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, delay: start + shown++ * 0.065, ease: EASE }}
              className="inline-block whitespace-pre"
            >
              {letter}
            </motion.span>
          ))}
        </span>
      ))}
    </h1>
  );
}

export function HeroSection() {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const start = 0.1;
  const fade = (delay: number) => ({
    initial: still ? (false as const) : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: start + delay, ease: EASE },
  });

  return (
    <section className="under-header on-dark relative overflow-hidden bg-[#06333A] xl:min-h-[max(700px,100svh)] xl:flex xl:items-end">
      {/* The photo sits above the text on small screens and behind it on large ones. It keeps
          its full width so the hospital's name board is never cropped. */}
      {/* On phones and tablets the name board would sit under the navigation, so the sky continues above the photo. */}
      <div aria-hidden="true" className="h-16 lg:hidden" style={{ background: SKY }} />
      <div className="relative aspect-video xl:absolute xl:inset-x-0 xl:top-0 overflow-hidden">
        {!imgFailed && (
          <motion.img
            initial={still ? false : { scale: 1.12 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.8, delay: Math.max(0, start - 0.4), ease: EASE }}
            src={`${IMAGE}.webp`}
            srcSet={`${IMAGE}-960.webp 960w, ${IMAGE}.webp 1672w`}
            sizes="100vw"
            width={1672}
            height={941}
            alt={t('hero.imageAlt')}
            fetchPriority="high"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top origin-top"
          />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#06333A] to-transparent to-30%" />
        <Heartbeat className={`xl:hidden absolute inset-x-0 bottom-0 ${PULSE}`} />
      </div>
      <div aria-hidden="true" className="hidden xl:block absolute inset-0 bg-gradient-to-t from-[#06333A] via-[#06333A]/88 via-45% to-transparent to-68%" />

      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#06333A]/80 via-[#06333A]/60 via-45% to-transparent" />

      <div className="relative w-full px-4 sm:px-6 lg:px-10 pb-6 pt-6">
        <TypedAfterHeartbeat text={t('home.leader.name')} className={`xl:hidden mb-4 text-xl sm:text-2xl ${DOCTOR}`} />
        <div className="flex flex-col-reverse xl:flex-row xl:items-end justify-between gap-x-12 gap-y-4">
          <WelcomeTitle start={start} />
          <div className="flex xl:flex-col items-end justify-between gap-6">
            <motion.a {...fade(0.7)} href="#home-start" aria-label={t('home.scroll')} className="relative order-2 xl:order-none hidden sm:flex w-28 h-28 shrink-0 items-center justify-center rounded-full text-[#FFFFFF] hover:text-[#8CE3DA] transition-colors">
              <svg viewBox="0 0 100 100" aria-hidden="true" className="spin-slow absolute inset-0 w-full h-full">
                <defs><path id="scroll-ring" d="M50 50 m-40 0 a40 40 0 1 1 80 0 a40 40 0 1 1 -80 0" /></defs>
                <text className="fill-current text-[9.5px] uppercase"><textPath href="#scroll-ring" textLength="246">{t('home.scrollRing')}</textPath></text>
              </svg>
              <ArrowDown className="w-5 h-5" aria-hidden="true" />
            </motion.a>
            <div className="max-w-[46ch] xl:w-[23rem] xl:pb-4 space-y-4">
              <motion.p {...fade(0.55)} className="text-[15px] leading-relaxed text-[#E3EAF0]">{t('hero.subheadline')}</motion.p>
              <HeroQuotes start={start} />
            </div>
          </div>
        </div>
        <motion.div {...fade(0.8)} className="mt-6 flex flex-wrap items-center gap-3">
          <Link to="/book-appointment" className={`${PILL} group bg-[#8CE3DA] hover:bg-white text-[#0B3C49]`}>
            {t('hero.primaryCta')}
            <ArrowRight className="w-4 h-4 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          {/* Fills the empty strip beside the button; smaller screens show it along the foot of the photo. */}
          <HeartbeatFill className={`hidden xl:block relative flex-1 self-stretch ml-4 ${PULSE}`} />
          {/* Same width as the text above it, so both start and end together. Smaller on low screens, where the help button floats beside it. */}
          <TypedAfterHeartbeat text={t('home.leader.name')} className={`hidden xl:block w-[23rem] text-[1.45rem] [@media(max-height:715px)]:text-[1.2rem] ${DOCTOR}`} />
        </motion.div>
        <motion.div {...fade(1)} className={`mt-6 border-t border-white/20 pt-4 pr-16 flex flex-wrap justify-between gap-x-8 gap-y-1 ${SMALL_ON_DARK}`}>
          <span>{t('home.strip')}</span>
        </motion.div>
      </div>
    </section>
  );
}
