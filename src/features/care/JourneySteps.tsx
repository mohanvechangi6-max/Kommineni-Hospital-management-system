import { useTranslation } from 'react-i18next';
import { CalendarCheck, Check, ClipboardCheck, FlaskConical, RotateCcw, Stethoscope } from 'lucide-react';
import type { AppointmentDto } from '../../services/api';
import { formatKolkataDate } from '../../utils/format';
import { TONES } from '../../utils/tones';
import { JOURNEY_STEPS, journeyStates } from './journey';

const LOOK = {
  appointment: { Icon: CalendarCheck, tone: 'blue' },
  checkIn: { Icon: ClipboardCheck, tone: 'teal' },
  consultation: { Icon: Stethoscope, tone: 'green' },
  tests: { Icon: FlaskConical, tone: 'cyan' },
  followUp: { Icon: RotateCcw, tone: 'blue' },
} as const;

/** Progress of one visit, for the patient's account. */
export function JourneySteps({ appointment }: { appointment: AppointmentDto }) {
  const { t } = useTranslation();
  const states = journeyStates(appointment);
  return (
    <ol className="space-y-2">
      {JOURNEY_STEPS.map((key) => {
        const { Icon, tone } = LOOK[key];
        const state = states[key];
        const dim = state === 'upcoming' || state === 'skipped';
        return (
          <li key={key} aria-current={state === 'current' ? 'step' : undefined} className="flex items-center gap-3 text-sm">
            <span className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${dim ? 'border-2 border-dashed border-[#8AA5A8] bg-white text-[#45606A]' : TONES[tone].solid}`}>
              {state === 'done' ? <Check className="w-4 h-4" aria-hidden="true" /> : <Icon className="w-4 h-4" aria-hidden="true" />}
            </span>
            <span className="flex-1 font-semibold text-[#0B3C49]">{t(`journey.steps.${key}.title`)}</span>
            <span className={state === 'current' ? `font-semibold ${TONES[tone].text}` : 'text-[#45606A]'}>
              {key === 'followUp' && appointment.followUpDate ? formatKolkataDate(appointment.followUpDate) : t(`journey.state.${state}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
