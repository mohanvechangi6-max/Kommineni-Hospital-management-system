import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export function NoticePage() {
  const { t } = useTranslation();
  return (
    <section className="bg-page py-14 sm:py-20">
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:text-[#0B3C49] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('futurePages.backHome')}</span>
          </Link>
        </div>

        <div className="rounded-lg border border-[#D5E8E6] bg-white p-6 sm:p-10 space-y-6">
          <div className="space-y-2.5">
            <p
              className="text-sm font-semibold text-[#0F766E]"
            >
              {t('futurePages.legal.kicker')}
            </p>
            <h1 className="text-2xl sm:text-[2rem] font-semibold leading-tight text-[#0B3C49]">
              {t('futurePages.legal.title')}
            </h1>
          </div>

          <p className="text-base leading-[1.7] text-[#45606A]">
            {t('futurePages.legal.body')}
          </p>

            <p className="text-[15px] leading-[1.65] text-[#0B3C49]/90">
              {t('futurePages.legal.whatToDo')}
            </p>

          <div className="pt-4 border-t border-[#D5E8E6] flex flex-wrap items-center gap-3">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-md bg-[#0F766E] hover:bg-[#0B5F59] text-white text-sm font-medium transition-colors"
            >
              <span>{t('futurePages.goToContact')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
