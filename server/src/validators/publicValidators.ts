import { z } from 'zod';

export const listQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    search: z.string().trim().max(100).optional(),
    sort: z
      .enum(['order_asc', 'order_desc', 'newest', 'oldest', 'price_asc', 'price_desc'])
      .optional(),
    department: z.string().trim().max(80).optional(),
    category: z.string().trim().max(80).optional(),
  })
  .strict();

export type ListQueryInput = z.infer<typeof listQuerySchema>;

export const contactSubmissionSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Please enter your full name (at least 2 characters).')
      .max(120, 'Name must be 120 characters or fewer.'),
    phone: z
      .string()
      .trim()
      .regex(
        /^[0-9+\-\s()]{7,20}$/,
        'Please enter a valid phone number (7 to 20 digits).'
      ),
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
      .transform((val) => (val && val.length > 0 ? val.toLowerCase() : null)),
    subject: z
      .string()
      .trim()
      .min(2, 'Please enter a short subject.')
      .max(150, 'Subject must be 150 characters or fewer.'),
    message: z
      .string()
      .trim()
      .min(10, 'Please enter a message of at least 10 characters.')
      .max(2000, 'Message must be 2000 characters or fewer.'),
    preferredLanguage: z.enum(['en', 'te']).default('en'),
    consentAcknowledged: z.literal(true, {
      message: 'Please confirm consent so our hospital desk may respond to your enquiry.',
    }),
  })
  .strict();

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;
