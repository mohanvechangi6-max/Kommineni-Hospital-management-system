import { useTranslation } from 'react-i18next';
import type { HealthPackageDto } from '../../services/api';
import { formatPaiseToInr, pickLocalized } from '../../utils/format';
import { DemoContentLabel } from '../../components/DemoNotice';
import { PackageFinder } from '../care/PackageFinder';
import { Reveal } from '../../components/Reveal';

interface HealthPackagesSectionProps {
  packages: HealthPackageDto[];
  onEnquirePackage: (packageName: string) => void;
}

export function HealthPackagesSection({
  packages,
  onEnquirePackage,
}: HealthPackagesSectionProps) {
  const { t } = useTranslation();

  return (
    <section id="packages" className="bg-page">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <Reveal className="space-y-3 max-w-2xl mb-10">
          <p className="text-sm font-semibold text-[#0F766E]">
            {t('packages.sectionLabel')}
          </p>
          <h1 className="text-[1.75rem] sm:text-[2.25rem] font-semibold leading-[1.2] text-[#0B3C49]">
            {t('packages.heading')}
          </h1>
          <p className="text-base text-[#45606A]">{t('packages.subtitle')}</p>
        </Reveal>

        <PackageFinder packages={packages} />

        {packages.length === 0 ? (
          <div className="rounded-2xl border border-[#D5E8E6] bg-white p-8 max-w-xl">
            <h3 className="text-lg font-semibold text-[#0B3C49]">
              {t('packages.emptyTitle')}
            </h3>
            <p className="mt-2 text-sm text-[#45606A]">{t('packages.emptyBody')}</p>
          </div>
        ) : (
          <>
            {/* Desktop side-by-side comparison table */}
            <Reveal className="hidden lg:block rounded-2xl border border-[#D5E8E6] bg-white overflow-hidden">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#D5E8E6] bg-page/70">
                    <th className="w-[22%] p-5 text-xs font-semibold text-[#45606A] align-top">
                      {t('packages.sectionLabel')}
                    </th>
                    {packages.map((pkg) => {
                      const price = formatPaiseToInr(pkg.pricePaise);
                      return (
                        <th
                          key={pkg._id}
                          className="p-5 align-top border-l border-[#D5E8E6]"
                        >
                          <div className="space-y-2">
                            {pkg.isDemo && <DemoContentLabel />}
                            <div className="text-lg font-semibold text-[#0B3C49]">
                              {pickLocalized(pkg.name)}
                            </div>
                            <div className="text-xs font-normal text-[#45606A]">
                              {pickLocalized(pkg.audience)}
                            </div>
                            <div className="pt-1 text-2xl font-semibold text-[#0B3C49] tabular-nums">
                              {price ?? t('packages.pricePending')}
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D5E8E6] text-sm">
                  <tr>
                    <th scope="row" className="p-5 font-medium text-[#45606A] align-top">
                      {t('packages.durationLabel')}
                    </th>
                    {packages.map((pkg) => (
                      <td
                        key={pkg._id}
                        className="p-5 border-l border-[#D5E8E6] text-[#0B3C49] align-top"
                      >
                        <div>{pickLocalized(pkg.estimatedDuration)}</div>
                        <div className="mt-1 text-xs text-[#0F766E] font-medium">
                          {pkg.fastingRequired
                            ? t('packages.fastingYes')
                            : t('packages.fastingNo')}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-5 font-medium text-[#45606A] align-top">
                      {t('packages.includedLabel')}
                    </th>
                    {packages.map((pkg) => (
                      <td
                        key={pkg._id}
                        className="p-5 border-l border-[#D5E8E6] align-top"
                      >
                        <ul className="space-y-2 text-[#0B3C49]">
                          {pkg.includedTests.map((testItem, idx) => (
                            <li key={idx} className="leading-snug">
                              • {pickLocalized(testItem)}
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row" className="p-5 font-medium text-[#45606A] align-top">
                      <span className="sr-only">{t('packages.enquireCta')}</span>
                    </th>
                    {packages.map((pkg) => (
                      <td
                        key={pkg._id}
                        className="p-5 border-l border-[#D5E8E6] align-top"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onEnquirePackage(pickLocalized(pkg.name) ?? '')
                          }
                          className="w-full min-h-[42px] px-4 py-2 rounded-full bg-[#0F766E] hover:bg-[#0B5F59] text-white text-sm font-medium transition-colors cursor-pointer"
                        >
                          {t('packages.enquireCta')}
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </Reveal>

            {/* Mobile & tablet stacked comparison cards (zero horizontal page scroll) */}
            <div className="lg:hidden space-y-6">
              {packages.map((pkg) => {
                const price = formatPaiseToInr(pkg.pricePaise);
                return (
                  <Reveal key={pkg._id}>
                  <article
                    className="rounded-2xl border border-[#D5E8E6] bg-white p-6 space-y-5"
                  >
                    <div className="space-y-2">
                      {pkg.isDemo && <DemoContentLabel />}
                      <h3 className="text-xl font-semibold text-[#0B3C49]">
                        {pickLocalized(pkg.name)}
                      </h3>
                      <p className="text-sm text-[#45606A]">
                        {pickLocalized(pkg.audience)}
                      </p>
                      <p className="text-2xl font-semibold text-[#0B3C49] tabular-nums">
                        {price ?? t('packages.pricePending')}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#D5E8E6] flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span className="text-[#0B3C49]">
                        {pickLocalized(pkg.estimatedDuration)}
                      </span>
                      <span aria-hidden="true" className="text-[#45606A]">
                        ·
                      </span>
                      <span className="text-[#0F766E] font-medium">
                        {pkg.fastingRequired
                          ? t('packages.fastingYes')
                          : t('packages.fastingNo')}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-[#45606A]">
                        {t('packages.includedLabel')}
                      </h4>
                      <ul className="space-y-1.5 text-sm text-[#0B3C49]">
                        {pkg.includedTests.map((testItem, idx) => (
                          <li key={idx}>• {pickLocalized(testItem)}</li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onEnquirePackage(pickLocalized(pkg.name) ?? '')
                      }
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-[#0F766E] hover:bg-[#0B5F59] text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      {t('packages.enquireCta')}
                    </button>
                  </article>
                  </Reveal>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
