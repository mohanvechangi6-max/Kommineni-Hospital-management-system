import { z } from 'zod';

/** Returns the number in E.164 form, or null when it is not a usable phone number. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!/^\+?[0-9\-\s()]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, '');

  if (trimmed.startsWith('+') && !digits.startsWith('91')) {
    return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
  }
  const match = /^(?:91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? `+91${match[1]}` : null;
}

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name (at least 2 characters).')
      .max(120, 'Name must be 120 characters or fewer.'),
    phone: z
      .string()
      .max(30)
      .transform((value, ctx) => {
        const phone = normalizePhone(value);
        if (!phone) {
          ctx.addIssue({ code: 'custom', message: 'Please enter a valid mobile number.' });
          return z.NEVER;
        }
        return phone;
      }),
    email: z
      .union([
        z.literal(''),
        z
          .string()
          .trim()
          .email('Please enter a valid email address.')
          .max(160, 'Email must be 160 characters or fewer.'),
      ])
      .optional()
      .transform((value) => (value ? value.toLowerCase() : null)),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be 128 characters or fewer.'),
    preferredLanguage: z.enum(['en', 'te']).default('en'),
    consentAcknowledged: z.literal(true, {
      message: 'Please confirm consent to create your account.',
    }),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({
    identifier: z.string().trim().min(1, 'Please enter your mobile number or email.').max(160),
    password: z.string().min(1, 'Please enter your password.').max(128),
  })
  .strict();

export type LoginInput = z.infer<typeof loginSchema>;
