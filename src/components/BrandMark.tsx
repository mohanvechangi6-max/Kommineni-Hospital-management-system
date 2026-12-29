import { useTranslation } from 'react-i18next';

const LOGO_PATH = '/src/assets/images/hospital_logo.png';

interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandMark({ compact = false, inverted = false }: BrandMarkProps) {
  const { t } = useTranslation();

  return (
    <span className="inline-flex items-center gap-2.5 min-w-0">
      <img
        src={LOGO_PATH}
        alt=""
        width={48}
        height={48}
        className="w-11 h-11 sm:w-12 sm:h-12 shrink-0"
      />
      <span
        className={`font-semibold tracking-tight whitespace-nowrap truncate ${
          inverted ? 'text-white' : 'text-[#0B3C49]'
        } ${compact ? 'text-sm sm:text-base' : 'text-base sm:text-[17px]'}`}
      >
        {compact ? t('brand.shortName') : t('brand.name')}
      </span>
    </span>
  );
}
