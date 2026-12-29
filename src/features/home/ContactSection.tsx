import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Navigation, Phone, Siren, type LucideIcon } from 'lucide-react';
import {
  ApiClientError,
  submitContactEnquiry,
  type ContactResponseDto,
  type HospitalSettingsDto,
} from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { CallLink } from '../../components/CallLink';
import { TONES, type ToneName } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { BTN_OUTLINE, Section } from '../../components/ui';

const RowIcon = ({ tone, Icon }: { tone: ToneName; Icon: LucideIcon }) => (
  <span className={`w-7 h-7 shrink-0 rounded-full inline-flex items-center justify-center ${TONES[tone].solid}`}>
    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
  </span>
);

/** WhatsApp links need the country code; a plain 10-digit number is Indian. */
const whatsappDigits = (phone: string) => {
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length === 10 ? `91${digits}` : digits;
};

interface ContactSectionProps {
  settings: HospitalSettingsDto;
  prefillSubject?: string;
  page?: boolean;
}

interface ContactFormValues {
  fullName: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  consentAcknowledged: boolean;
}

export function ContactSection({ settings, prefillSubject, page = false }: ContactSectionProps) {
  const { t } = useTranslation();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<ContactResponseDto | null>(null);

  const formSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(2, t('contact.validation.fullNameRequired')).max(120),
        phone: z
          .string()
          .trim()
          .regex(/^[0-9+\-\s()]{7,20}$/, t('contact.validation.phoneInvalid')),
        email: z
          .union([z.literal(''), z.string().trim().email(t('contact.validation.emailInvalid'))]),
        subject: z.string().trim().min(2, t('contact.validation.subjectRequired')).max(150),
        message: z.string().trim().min(10, t('contact.validation.messageMin')).max(2000),
        consentAcknowledged: z.boolean().refine((val) => val === true, {
          message: t('contact.validation.consentRequired'),
        }),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      subject: '',
      message: '',
      consentAcknowledged: false,
    },
  });

  useEffect(() => {
    if (prefillSubject && prefillSubject.trim().length > 0) {
      setSubmittedResult(null);
      setValue('subject', prefillSubject.trim(), { shouldValidate: false });
    }
  }, [prefillSubject, setValue]);

  const onSubmit = async (values: ContactFormValues) => {
    setServerError(null);
    try {
      const response = await submitContactEnquiry({
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
        preferredLanguage: 'en',
        consentAcknowledged: true,
      });
      setSubmittedResult(response);
      reset();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'RATE_LIMITED' || err.status === 429) {
          setServerError(t('contact.errors.rateLimited'));
          return;
        }
        if (err.fields) {
          for (const [field, msg] of Object.entries(err.fields)) {
            if (
              field === 'fullName' ||
              field === 'phone' ||
              field === 'email' ||
              field === 'subject' ||
              field === 'message' ||
              field === 'consentAcknowledged'
            ) {
              setError(field, { type: 'server', message: msg });
            }
          }
        }
        setServerError(err.message || t('contact.errors.generic'));
      } else {
        setServerError(t('contact.errors.generic'));
      }
    }
  };

  const addressText = pickLocalized(settings.address);
  const opdHoursText = pickLocalized(settings.opdHours);

  return (
    <Section id="contact" tone="blue" page={page} label={t('contact.sectionLabel')} title={t('contact.heading')} subtitle={t('contact.subtitle')}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left column: HospitalSettings details */}
          <Reveal from="left" className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#D5E8E6] bg-white p-6 space-y-4">
              <h3 className="text-base font-semibold text-[#0B3C49]">
                {t('contact.detailsHeading')}
              </h3>

              <dl className="divide-y divide-[#D5E8E6] text-sm">
                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="cyan" Icon={MapPin} />
                    {t('contact.addressLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49]">
                    {addressText ?? t('contact.detailsComingSoon')}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="blue" Icon={Phone} />
                    {t('contact.receptionPhoneLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49] tabular-nums">
                    {settings.receptionPhone ? (
                      <CallLink
                        number={settings.receptionPhone}
                        className="text-[#0F766E] hover:underline font-medium"
                      >
                        {settings.receptionPhone}
                      </CallLink>
                    ) : (
                      t('contact.detailsComingSoon')
                    )}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="red" Icon={Siren} />
                    {t('contact.emergencyPhoneLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49] tabular-nums">
                    {settings.emergencyPhone ? (
                      <CallLink
                        number={settings.emergencyPhone}
                        className="text-[#B42318] hover:underline font-medium"
                      >
                        {settings.emergencyPhone}
                      </CallLink>
                    ) : (
                      t('contact.detailsComingSoon')
                    )}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="teal" Icon={Mail} />
                    {t('contact.emailLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49]">
                    {settings.email ? (
                      <a
                        href={`mailto:${settings.email}`}
                        className="break-words text-[#0F766E] hover:underline font-medium"
                      >
                        {settings.email}
                      </a>
                    ) : (
                      t('contact.detailsComingSoon')
                    )}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]"><RowIcon tone="green" Icon={MessageCircle} />{t('contact.whatsappLabel')}</dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49]">
                    {settings.whatsappPhone ? (
                      <a
                        href={`https://wa.me/${whatsappDigits(settings.whatsappPhone)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0F766E] hover:underline font-medium"
                      >
                        {t('contact.whatsappAction')} ({settings.whatsappPhone})
                      </a>
                    ) : (
                      t('contact.detailsComingSoon')
                    )}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="cyan" Icon={Clock} />
                    {t('contact.opdHoursLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49]">
                    {opdHoursText ?? t('contact.detailsComingSoon')}
                  </dd>
                </div>

                <div className="py-3">
                  <dt className="flex items-center gap-2 text-xs font-medium text-[#45606A]">
                    <RowIcon tone="teal" Icon={Navigation} />
                    {t('contact.mapLabel')}
                  </dt>
                  <dd className="mt-1 pl-9 text-[#0B3C49]">
                    {settings.mapDirectionsUrl ? (
                      <a
                        href={settings.mapDirectionsUrl}
                        rel="noopener noreferrer"
                        target="_blank"
                        className={BTN_OUTLINE}
                      >
                        {t('contact.directions')}
                      </a>
                    ) : (
                      t('contact.detailsComingSoon')
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </Reveal>

          {/* Right column: Working validated MongoDB contact form */}
          <Reveal from="right" className="lg:col-span-7 rounded-2xl border border-[#D5E8E6] bg-white p-6 sm:p-8">
            <h3 className="text-xl font-semibold text-[#0B3C49] mb-6">
              {t('contact.formHeading')}
            </h3>

            {submittedResult ? (
              <div
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-[#0F766E]/30 bg-[#0F766E]/5 p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5 text-[#0F766E]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h4 className="text-lg font-semibold text-[#0B3C49]">
                    {t('contact.successTitle')}
                  </h4>
                </div>
                <p className="text-base text-[#0B3C49] tabular-nums">
                  {t('contact.successBody', {
                    referenceId: submittedResult.referenceId,
                  })}
                </p>
                {submittedResult.notificationStatus === 'email_not_configured' && (
                  <p className="text-sm text-[#45606A] border-t border-[#D5E8E6] pt-3">
                    {t('contact.emailNotConfiguredNote')}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setSubmittedResult(null)}
                  className="inline-flex items-center justify-center min-h-[42px] px-4 py-2 rounded-full border border-[#0B3C49] text-[#0B3C49] hover:bg-[#0F766E] hover:text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {t('contact.sendAnother')}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="space-y-5"
              >
                {serverError && (
                  <div
                    role="alert"
                    className="rounded-md border border-[#B42318]/35 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B42318]"
                  >
                    {serverError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-fullName"
                      className="block text-sm font-medium text-[#0B3C49] mb-1.5"
                    >
                      {t('contact.fullNameLabel')} *
                    </label>
                    <input
                      id="contact-fullName"
                      type="text"
                      autoComplete="name"
                      placeholder={t('contact.fullNamePlaceholder')}
                      aria-invalid={Boolean(errors.fullName)}
                      {...register('fullName')}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#B3CECB] text-base text-[#0B3C49] placeholder:text-[#5A727A]"
                    />
                    {errors.fullName && (
                      <p className="mt-1.5 text-xs text-[#B42318]">
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-[#0B3C49] mb-1.5"
                    >
                      {t('contact.phoneLabel')} *
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder={t('contact.phonePlaceholder')}
                      aria-invalid={Boolean(errors.phone)}
                      {...register('phone')}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#B3CECB] text-base text-[#0B3C49] placeholder:text-[#5A727A]"
                    />
                    {errors.phone && (
                      <p className="mt-1.5 text-xs text-[#B42318]">
                        {errors.phone.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-[#0B3C49] mb-1.5"
                    >
                      {t('contact.emailInputLabel')}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      placeholder={t('contact.emailPlaceholder')}
                      aria-invalid={Boolean(errors.email)}
                      {...register('email')}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#B3CECB] text-base text-[#0B3C49] placeholder:text-[#5A727A]"
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-[#B42318]">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-sm font-medium text-[#0B3C49] mb-1.5"
                    >
                      {t('contact.subjectLabel')} *
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      placeholder={t('contact.subjectPlaceholder')}
                      aria-invalid={Boolean(errors.subject)}
                      {...register('subject')}
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border border-[#B3CECB] text-base text-[#0B3C49] placeholder:text-[#5A727A]"
                    />
                    {errors.subject && (
                      <p className="mt-1.5 text-xs text-[#B42318]">
                        {errors.subject.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#0B3C49] mb-1.5"
                  >
                    {t('contact.messageLabel')} *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    placeholder={t('contact.messagePlaceholder')}
                    aria-invalid={Boolean(errors.message)}
                    {...register('message')}
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#B3CECB] text-base text-[#0B3C49] placeholder:text-[#5A727A]"
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs text-[#B42318]">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <div className="pt-1">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('consentAcknowledged')}
                      className="mt-1 w-4 h-4 rounded-xs border-[#B3CECB] accent-[#0F766E] shrink-0"
                    />
                    <span className="text-sm leading-relaxed text-[#45606A]">
                      {t('contact.consentLabel')}
                    </span>
                  </label>
                  {errors.consentAcknowledged && (
                    <p className="mt-1.5 text-xs text-[#B42318]">
                      {errors.consentAcknowledged.message}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center min-h-[46px] px-6 py-3 rounded-full bg-[#0F766E] hover:bg-[#0B5F59] disabled:opacity-60 text-white text-[15px] font-medium transition-colors cursor-pointer"
                  >
                    {isSubmitting
                      ? t('contact.submittingButton')
                      : t('contact.submitButton')}
                  </button>
                </div>
              </form>
            )}
          </Reveal>
        </div>
      {settings.mapEmbedUrl && (
        <iframe
          title={t('contact.mapTitle')}
          src={settings.mapEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="mt-8 w-full h-[360px] rounded-2xl border border-[#D5E8E6]"
        />
      )}
    </Section>
  );
}
