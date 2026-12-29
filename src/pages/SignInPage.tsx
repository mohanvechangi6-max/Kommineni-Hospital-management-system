import { useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { AuthAlert, AuthCard, AuthField, AuthSubmit, authErrorKey } from '../features/auth/AuthCard';
import { useAuth } from '../hooks/useAuth';

export function SignInPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const { user, login } = useAuth();
  const [errorKey, setErrorKey] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        identifier: z.string().trim().min(1, t('auth.validation.identifierRequired')).max(160),
        password: z.string().min(1, t('auth.validation.passwordRequired')).max(128),
      }),
    [t]
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { identifier: '', password: '' } });

  if (user) return <Navigate to={location.state?.from ?? '/account'} replace />;

  const onSubmit = handleSubmit(async (values) => {
    setErrorKey(null);
    try {
      await login.mutateAsync(values);
    } catch (err) {
      setErrorKey(authErrorKey(err));
    }
  });

  return (
    <AuthCard title={t('auth.signIn.title')} subtitle={t('auth.signIn.subtitle')}>
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <AuthAlert message={errorKey && t(errorKey)} />
        <AuthField
          id="signin-identifier"
          type="text"
          autoComplete="username"
          label={t('auth.identifierLabel')}
          error={errors.identifier?.message}
          {...register('identifier')}
        />
        <AuthField
          id="signin-password"
          type="password"
          autoComplete="current-password"
          label={t('auth.passwordLabel')}
          error={errors.password?.message}
          {...register('password')}
        />
        <AuthSubmit busy={isSubmitting}>
          {isSubmitting ? t('auth.signIn.submitting') : t('nav.signIn')}
        </AuthSubmit>
      </form>
      <p className="pt-5 border-t border-[#D5E8E6] text-sm text-[#45606A]">
        {t('auth.signIn.noAccount')}{' '}
        <Link to="/register" state={location.state} className="font-semibold text-[#0F766E] hover:underline">
          {t('nav.register')}
        </Link>
      </p>
    </AuthCard>
  );
}
