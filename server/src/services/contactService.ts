import crypto from 'crypto';
import { ContactMessage } from '../models/ContactMessage.ts';
import { getNextSequence } from '../models/Counter.ts';
import { env } from '../config/env.ts';
import { logger } from '../config/logger.ts';
import type { ContactSubmissionInput } from '../validators/publicValidators.ts';

function getKolkataYear(): number {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  });
  return Number(formatter.format(new Date()));
}

export async function createContactMessage(
  input: ContactSubmissionInput,
  context: { requestId?: string; ip?: string }
) {
  const year = getKolkataYear();
  const seq = await getNextSequence(`contact_inquiry_${year}`);
  const referenceId = `INQ-${year}-${String(seq).padStart(4, '0')}`;

  const submittedIpHash = context.ip
    ? crypto.createHash('sha256').update(context.ip).digest('hex').slice(0, 16)
    : null;

  const notificationStatus = env.integrations.emailConfigured
    ? 'sent'
    : 'email_not_configured';

  const saved = await ContactMessage.create({
    referenceId,
    fullName: input.fullName,
    phone: input.phone,
    email: input.email ?? null,
    subject: input.subject,
    message: input.message,
    preferredLanguage: input.preferredLanguage,
    consentAcknowledged: input.consentAcknowledged,
    status: 'received',
    notificationStatus,
    requestId: context.requestId ?? null,
    submittedIpHash,
  });

  if (!env.integrations.emailConfigured) {
    logger.warn(
      {
        event: 'contact_notification_unconfigured',
        referenceId,
        requestId: context.requestId,
      },
      'Contact message saved to MongoDB; outbound email notification is not configured.'
    );
  } else {
    logger.info(
      {
        event: 'contact_message_created',
        referenceId,
        requestId: context.requestId,
      },
      'Contact message saved.'
    );
  }

  return {
    id: String(saved._id),
    referenceId: saved.referenceId,
    status: saved.status,
    notificationStatus: saved.notificationStatus,
    createdAt: saved.createdAt,
  };
}
