import { useTranslation } from 'react-i18next';

export function DemoContentLabel({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={`inline-block text-[12px] font-medium text-[#0B3C49] border border-[#0B3C49]/25 bg-[#D6F0EC]/60 px-2 py-0.5 rounded-sm whitespace-nowrap ${className}`}
    >
      {t('demo.label')}
    </span>
  );
}
