import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import type { PatientDetails } from '../../services/api';
import { isValidPhone } from '../../utils/format';
import { AuthField } from '../auth/AuthCard';
import { ChoiceGroup, PRIMARY, StepActions, StepHeading } from './ui';

export type PatientForm = Omit<PatientDetails, 'age' | 'gender' | 'type' | 'email'> & {
  age: string;
  gender: PatientDetails['gender'] | '';
  email: string;
  type: PatientDetails['type'] | '';
};

export function PatientStep({
  values,
  onBack,
  onNext,
}: {
  values: PatientForm;
  onBack: () => void;
  onNext: (values: PatientForm) => void;
}) {
  const { t } = useTranslation();
  const schema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(2, t('contact.validation.fullNameRequired')).max(120),
        age: z
          .string()
          .trim()
          .refine((v) => /^\d{1,3}$/.test(v) && Number(v) <= 120, t('booking.validation.age')),
        gender: z.enum(['male', 'female', 'other'], { error: t('booking.validation.gender') }),
        phone: z.string().trim().refine(isValidPhone, t('auth.validation.phoneInvalid')),
        email: z.union([z.literal(''), z.string().trim().email(t('contact.validation.emailInvalid')).max(160)]),
        type: z.enum(['new', 'existing'], { error: t('booking.validation.type') }),
      }),
    [t]
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PatientForm>({ resolver: zodResolver(schema) as any, defaultValues: values });

  return (
    <form onSubmit={handleSubmit(onNext)} noValidate className="space-y-5">
      <StepHeading title={t('booking.patientTitle')} body={t('booking.patientBody')} />
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-5 items-start">
        <AuthField id="booking-name" type="text" autoComplete="name" label={`${t('booking.patientName')} *`} error={errors.fullName?.message} {...register('fullName')} />
        <AuthField id="booking-age" type="text" inputMode="numeric" maxLength={3} label={`${t('booking.age')} *`} error={errors.age?.message} {...register('age')} />
      </div>
      <Controller
        control={control}
        name="gender"
        render={({ field }) => (
          <ChoiceGroup
            legend={`${t('booking.gender')} *`}
            name="gender"
            value={field.value}
            onChange={field.onChange}
            error={errors.gender?.message}
            options={(['male', 'female', 'other'] as const).map((value) => ({ value, label: t(`booking.genders.${value}`) }))}
          />
        )}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
        <AuthField id="booking-phone" type="tel" autoComplete="tel" label={`${t('auth.phoneLabel')} *`} error={errors.phone?.message} {...register('phone')} />
        <AuthField id="booking-email" type="email" autoComplete="email" label={t('auth.emailLabel')} error={errors.email?.message} {...register('email')} />
      </div>
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <ChoiceGroup
            legend={`${t('booking.patientType')} *`}
            name="patientType"
            value={field.value}
            onChange={field.onChange}
            error={errors.type?.message}
            options={(['new', 'existing'] as const).map((value) => ({
              value,
              label: t(`booking.patientTypes.${value}`),
              hint: t(`booking.patientTypes.${value}Hint`),
            }))}
          />
        )}
      />
      <StepActions onBack={onBack}>
        <button type="submit" className={PRIMARY}>
          {t('booking.continue')}
        </button>
      </StepActions>
    </form>
  );
}
