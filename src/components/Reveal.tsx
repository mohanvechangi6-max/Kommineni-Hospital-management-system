import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const OFFSETS = {
  up: { x: 0, y: 32 },
  left: { x: -48, y: 0 },
  right: { x: 48, y: 0 },
} as const;

/** Fades and slides its content in once, when it scrolls into view. Static for reduced-motion users. */
export function Reveal({
  children,
  as = 'div',
  from = 'up',
  delay = 0,
  className,
}: {
  children: ReactNode;
  as?: 'div' | 'li';
  from?: keyof typeof OFFSETS;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      initial={prefersReduced ? false : { opacity: 0, ...OFFSETS[from] }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </Tag>
  );
}
