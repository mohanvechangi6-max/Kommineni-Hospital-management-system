import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FileText, Upload } from 'lucide-react';
import type { ConsultationType } from '../../services/api';
import { ChoiceGroup, PRIMARY, StepActions, StepHeading } from './ui';

const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_BYTES = 5 * 1024 * 1024;

export interface ConsultationForm {
  consultationType: ConsultationType;
  reason: string;
  report: File | null;
}

export function ConsultationStep({
  values,
  offered,
  onChange,
  onBack,
  onNext,
}: {
  values: ConsultationForm;
  offered: ConsultationType[];
  onChange: (values: Partial<ConsultationForm>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const [showErrors, setShowErrors] = useState(false);
  const [fileError, setFileError] = useState(false);
  const reasonError = showErrors && values.reason.trim().length < 3;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (values.reason.trim().length >= 3) onNext();
    else document.getElementById('booking-reason')?.focus();
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <StepHeading title={t('booking.consultationTitle')} />
      <ChoiceGroup
        legend={t('booking.consultationType')}
        name="consultationType"
        value={values.consultationType}
        onChange={(consultationType) => onChange({ consultationType })}
        options={(['in_person', 'phone', 'video'] as const).map((value) => ({
          value,
          label: t(`booking.types.${value}`),
          hint: offered.includes(value) ? t(`booking.types.${value}Hint`) : t('booking.typeNotOffered'),
          disabled: !offered.includes(value),
        }))}
      />
      <div>
        <label htmlFor="booking-reason" className="block text-sm font-medium text-[#0B3C49] mb-1.5">
          {t('booking.reason')} *
        </label>
        <textarea
          id="booking-reason"
          rows={4}
          maxLength={500}
          value={values.reason}
          onChange={(e) => onChange({ reason: e.target.value })}
          aria-invalid={reasonError}
          aria-describedby="booking-reason-note"
          className={`w-full px-3.5 py-2.5 rounded-md border text-base text-[#0B3C49] ${reasonError ? 'border-[#B42318]' : 'border-[#B3CECB]'}`}
        />
        <p id="booking-reason-note" className={`mt-1 text-xs ${reasonError ? 'text-[#B42318]' : 'text-[#45606A]'}`}>
          {reasonError ? t('booking.validation.reason') : t('booking.reasonHint')}
        </p>
      </div>
      <div>
        <p className="text-sm font-medium text-[#0B3C49] mb-1.5">{t('booking.report')}</p>
        {values.report ? (
          <div className="flex items-center gap-3 rounded-md border border-[#B3CECB] p-3.5 text-sm">
            <FileText className="w-5 h-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-[#0B3C49]">{values.report.name}</span>
            <button type="button" onClick={() => onChange({ report: null })} className="font-semibold text-[#B42318] hover:underline cursor-pointer">
              {t('booking.removeReport')}
            </button>
          </div>
        ) : (
          <label className="flex items-center justify-center gap-2 min-h-[64px] rounded-md border border-dashed border-[#8AA5A8] text-sm font-medium text-[#0F766E] hover:bg-page cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0F766E]">
            <Upload className="w-4 h-4" aria-hidden="true" />
            {t('booking.chooseReport')}
            <input
              type="file"
              id="booking-report"
              accept=".pdf,.jpg,.jpeg,.png"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const valid = FILE_TYPES.includes(file.type) && file.size > 0 && file.size <= MAX_BYTES;
                setFileError(!valid);
                if (valid) onChange({ report: file });
              }}
            />
          </label>
        )}
        <p role={fileError ? 'alert' : undefined} className={`mt-1 text-xs ${fileError ? 'text-[#B42318]' : 'text-[#45606A]'}`}>
          {fileError ? t('booking.errors.file') : t('booking.reportHint')}
        </p>
      </div>
      <StepActions onBack={onBack}>
        <button type="submit" className={PRIMARY}>
          {t('booking.continue')}
        </button>
      </StepActions>
    </form>
  );
}
