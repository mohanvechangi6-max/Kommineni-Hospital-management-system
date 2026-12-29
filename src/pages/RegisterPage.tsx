import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { AuthAlert, AuthCard, AuthField, AuthSubmit, authErrorKey } from '../features/auth/AuthCard';
import { useAuth } from '../hooks/useAuth';
import { ApiClientError } from '../services/api';
import { isValidPhone } from '../utils/format';

export function RegisterPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const { user, register: createAccount } = useAuth();
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z
        .object({
          fullName: z.string().trim().min(2, t('contact.validation.fullNameRequired')).max(120),
          phone: z.string().trim().refine(isValidPhone, t('auth.validation.phoneInvalid')),
          email: z.union([
            z.literal(''),
            z.string().trim().email(t('contact.validation.emailInvalid')).max(160),
          ]),
          password: z
            .string()
            .min(8, t('auth.validation.passwordMin'))
            .max(128, t('auth.validation.passwordMax')),
          confirmPassword: z.string(),
          consentAcknowledged: z.boolean().refine((v) => v, t('auth.validation.consentRequired')),
        })
        .refine((v) => v.password === v.confirmPassword, {
          path: ['confirmPassword'],
          message: t('auth.validation.passwordMismatch'),
        }),
    [t]
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      consentAcknowledged: false,
    },
  });

  if (user) return <Navigate to={location.state?.from ?? '/account'} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setErrorKey(null);
    try {
      await createAccount.mutateAsync({
        fullName: values.fullName,
        phone: values.phone,
        email: values.email,
        password: values.password,
        preferredLanguage: 'en',
        consentAcknowledged: true,
      });
    } catch (err) {
      const key = authErrorKey(err);
      const code = err instanceof ApiClientError ? err.code : '';
      if (code === 'PHONE_TAKEN') setError('phone', { message: t(key) }, { shouldFocus: true });
      else if (code === 'EMAIL_TAKEN') setError('email', { message: t(key) }, { shouldFocus: true });
      else setErrorKey(key);
    }
  });

  return (
    <AuthCard title={t('auth.register.title')} subtitle={t('auth.register.subtitle')}>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <AuthAlert message={errorKey && t(errorKey)} />
        <AuthField
          id="register-fullName"
          type="text"
          autoComplete="name"
          label={`${t('contact.fullNameLabel')} *`}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <AuthField
          id="register-phone"
          type="tel"
          autoComplete="tel"
          label={`${t('auth.phoneLabel')} *`}
          hint={t('auth.phoneHint')}
          error={errors.phone?.message}
          {...register('phone')}
        />
        <AuthField
          id="register-email"
          type="email"
          autoComplete="email"
          label={t('auth.emailLabel')}
          error={errors.email?.message}
          {...register('email')}
        />
        <AuthField
          id="register-password"
          type="password"
          autoComplete="new-password"
          label={`${t('auth.passwordLabel')} *`}
          hint={t('auth.passwordHint')}
          error={errors.password?.message}
          {...register('password')}
        />
        <AuthField
          id="register-confirmPassword"
          type="password"
          autoComplete="new-password"
          label={`${t('auth.confirmPasswordLabel')} *`}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register('consentAcknowledged')}
              className="mt-1 w-4 h-4 accent-[#0F766E] shrink-0"
            />
            <span className="text-sm leading-relaxed text-[#45606A]">{t('auth.consentLabel')}</span>
          </label>
          {errors.consentAcknowledged && (
            <p className="mt-1.5 text-xs text-[#B42318]">{errors.consentAcknowledged.message}</p>
          )}
        </div>
        <AuthSubmit busy={isSubmitting}>
          {isSubmitting ? t('auth.register.submitting') : t('auth.register.submit')}
        </AuthSubmit>
      </form>
      <p className="pt-5 border-t border-[#D5E8E6] text-sm text-[#45606A]">
        {t('auth.register.haveAccount')}{' '}
        <Link to="/sign-in" state={location.state} className="font-semibold text-[#0F766E] hover:underline">
          {t('nav.signIn')}
        </Link>
      </p>
    </AuthCard>
  );
}
