import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

export const STEPS = ['department', 'doctor', 'patient', 'schedule', 'consultation', 'payment', 'confirmation'] as const;

/** Finished steps can be reopened until the appointment is booked. */
export function StepIndicator({
  step,
  locked,
  complete = false,
  onSelect,
}: {
  step: number;
  locked: boolean;
  complete?: boolean;
  onSelect: (step: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="md:hidden space-y-2">
        <p className="text-sm font-semibold text-[#0B3C49]">
          {t('booking.stepOf', { step, total: STEPS.length })}: {t(`booking.steps.${STEPS[step - 1]}`)}
        </p>
        <div className="h-1.5 rounded-full bg-[#D5E8E6] overflow-hidden">
          <div className="h-full rounded-full bg-[#0F766E] transition-[width]" style={{ width: `${(step / STEPS.length) * 100}%` }} />
        </div>
      </div>
      <ol aria-label={t('booking.progress')} className="hidden md:flex items-start">
        {STEPS.map((name, i) => {
          const number = i + 1;
          const done = number < step || complete;
          const current = number === step;
          return (
            <Fragment key={name}>
              {i > 0 && <li aria-hidden="true" className={`mt-[18px] h-0.5 flex-1 ${number <= step ? 'bg-[#0F766E]' : 'bg-[#B3CECB]'}`} />}
              <li className="w-[92px] lg:w-[108px]">
                <button
                  type="button"
                  disabled={locked || number >= step}
                  aria-current={current ? 'step' : undefined}
                  onClick={() => onSelect(number)}
                  className="w-full flex flex-col items-center gap-1.5 enabled:cursor-pointer"
                >
                  <span
                    className={`w-9 h-9 rounded-full inline-flex items-center justify-center text-sm font-semibold ${
                      done
                        ? 'bg-[#0F766E] text-white'
                        : current
                          ? 'bg-[#0F766E] text-white ring-4 ring-[#D6F0EC]'
                          : 'bg-white border border-[#B3CECB] text-[#45606A]'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" aria-hidden="true" /> : number}
                  </span>
                  <span className={`text-xs text-center leading-tight ${current ? 'font-semibold text-[#0B3C49]' : 'text-[#45606A]'}`}>
                    {t(`booking.steps.${name}`)}
                  </span>
                </button>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}
