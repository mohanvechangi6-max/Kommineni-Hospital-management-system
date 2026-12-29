import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };
const COLORS = { success: 'text-[#0F766E]', error: 'text-[#B42318]', info: 'text-[#0B3C49]' };

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((x) => x.id !== id)), []);
  const show = useCallback(
    (message: string, kind: ToastKind = 'success') => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, kind, message }]);
      setTimeout(() => dismiss(id), 6000);
    },
    [dismiss]
  );

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed z-50 inset-x-4 bottom-4 sm:left-auto sm:w-[360px] flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map(({ id, kind, message }) => {
            const Icon = ICONS[kind];
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-auto flex items-start gap-3 rounded-lg border border-[#D5E8E6] bg-white p-4 shadow-lg"
              >
                <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${COLORS[kind]}`} aria-hidden="true" />
                <p className="flex-1 text-sm text-[#0B3C49]">{message}</p>
                <button
                  type="button"
                  onClick={() => dismiss(id)}
                  aria-label={t('notifications.dismiss')}
                  className="p-1 -m-1 text-[#45606A] hover:text-[#0B3C49] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}
