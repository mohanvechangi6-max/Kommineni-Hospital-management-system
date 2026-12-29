/** One colour family. Text shades are dark enough to read on white and on the family's own tint. */
const tone = (soft: string, solid: string, text: string, border: string, bar: string, hover: string) => ({
  /** Tinted card or label. */ soft,
  /** Icon badge with a white icon. */ solid,
  text,
  border,
  /** Thin accent line. */ bar,
  /** Filled on hover, inside a `group`. */ hover,
});

export const TONES = {
  red: tone('bg-red-50', 'bg-red-600 text-white', 'text-red-700', 'border-red-200', 'bg-red-500', 'hover:bg-red-700 hover:border-red-700'),
  green: tone('bg-emerald-50', 'bg-emerald-600 text-white', 'text-emerald-800', 'border-emerald-200', 'bg-emerald-500', 'hover:bg-emerald-700 hover:border-emerald-700'),
  teal: tone('bg-teal-50', 'bg-teal-600 text-white', 'text-teal-800', 'border-teal-200', 'bg-teal-500', 'hover:bg-teal-700 hover:border-teal-700'),
  cyan: tone('bg-cyan-50', 'bg-cyan-700 text-white', 'text-cyan-800', 'border-cyan-200', 'bg-cyan-500', 'hover:bg-cyan-700 hover:border-cyan-700'),
  blue: tone('bg-sky-50', 'bg-sky-600 text-white', 'text-sky-800', 'border-sky-200', 'bg-sky-500', 'hover:bg-sky-700 hover:border-sky-700'),
} as const;
export type ToneName = keyof typeof TONES;

/** Neighbouring departments differ. Red is only for the heart, blood vessels and emergency care. */
const DEPARTMENT_TONES: Record<string, ToneName> = {
  cardiology: 'red', neurology: 'blue', orthopaedics: 'teal', 'general-medicine': 'green', 'general-surgery': 'teal',
  gastroenterology: 'cyan', nephrology: 'blue', urology: 'teal', gynaecology: 'green', paediatrics: 'cyan',
  dermatology: 'teal', ent: 'blue', pulmonology: 'cyan', ophthalmology: 'green', dentistry: 'blue', psychiatry: 'teal',
  oncology: 'blue', radiology: 'cyan', endocrinology: 'green', 'plastic-surgery': 'teal', 'vascular-surgery': 'red',
  rheumatology: 'blue', 'critical-care-medicine': 'red', anaesthesiology: 'teal', 'emergency-medicine': 'red',
  'physiotherapy-rehabilitation': 'green', 'pain-management': 'cyan',
};
const CYCLE: ToneName[] = ['teal', 'blue', 'green', 'cyan'];

/** Colour for items the hospital adds itself: neighbours in a list always differ. */
export const toneAt = (index: number) => TONES[CYCLE[index % CYCLE.length]];

export function departmentTone(slug = '') {
  const known = DEPARTMENT_TONES[slug.replace(/^demo-/, '')];
  return known ? TONES[known] : toneAt([...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0));
}
