import type { DepartmentDto } from '../../services/api';

/**
 * Which department usually sees a problem. This only points to a department; it never names an illness.
 * The first published slug wins. The hospital's medical team should review this list.
 */
export const PROBLEMS = [
  { key: 'heart', slugs: ['cardiology'], words: 'heart chest bp blood pressure palpitation cholesterol' },
  { key: 'bones', slugs: ['orthopaedics', 'rheumatology'], words: 'bone joint knee back neck shoulder pain fracture sprain leg arm arthritis' },
  { key: 'fever', slugs: ['general-medicine'], words: 'fever cold cough weakness tired tiredness flu infection' },
  { key: 'breathing', slugs: ['pulmonology', 'general-medicine'], words: 'breath breathing asthma lungs wheeze cough' },
  { key: 'stomach', slugs: ['gastroenterology', 'general-medicine'], words: 'stomach acidity gas digestion vomiting loose motion constipation liver abdomen' },
  { key: 'nerves', slugs: ['neurology', 'general-medicine'], words: 'headache migraine dizzy dizziness nerve numb fits seizure memory' },
  { key: 'skin', slugs: ['dermatology'], words: 'skin hair rash itching pimples acne allergy nails' },
  { key: 'ent', slugs: ['ent'], words: 'ear nose throat hearing sinus tonsil snoring' },
  { key: 'eyes', slugs: ['ophthalmology'], words: 'eye eyes vision sight cataract glasses' },
  { key: 'teeth', slugs: ['dentistry'], words: 'tooth teeth gum dental mouth' },
  { key: 'women', slugs: ['gynaecology'], words: 'pregnancy pregnant periods women gynaec' },
  { key: 'child', slugs: ['paediatrics'], words: 'child baby kid infant children' },
  { key: 'kidney', slugs: ['urology', 'nephrology'], words: 'urine kidney stone prostate bladder' },
  { key: 'sugar', slugs: ['endocrinology', 'general-medicine'], words: 'sugar diabetes thyroid hormone weight' },
  { key: 'mind', slugs: ['psychiatry'], words: 'stress sleep anxiety sad mood depression' },
  { key: 'unsure', slugs: ['general-medicine'], words: '' },
] as const;
export type Problem = (typeof PROBLEMS)[number];

export function matchProblems(text: string): readonly Problem[] {
  const words = text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  if (words.length === 0) return PROBLEMS;
  return PROBLEMS.filter((p) => words.some((w) => p.words.split(' ').some((x) => x.startsWith(w) || (x.length > 3 && w.startsWith(x)))));
}

export function departmentFor(problem: Problem, departments: DepartmentDto[]): DepartmentDto | null {
  for (const slug of problem.slugs) {
    const found = departments.find((d) => d.slug.replace(/^demo-/, '') === slug);
    if (found) return found;
  }
  return null;
}
