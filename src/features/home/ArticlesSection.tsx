import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lightbulb, Play, Search } from 'lucide-react';
import type { ArticleDto, HealthTipDto } from '../../services/api';
import { formatKolkataDate, pickLocalized } from '../../utils/format';
import { TONES, toneAt } from '../../utils/tones';
import { DemoContentLabel } from '../../components/DemoNotice';
import { DepartmentPhoto } from '../../components/DepartmentPhoto';
import { Reveal } from '../../components/Reveal';
import { CARD, FIELD, FilterChips, Notice, Section } from '../../components/ui';

export function ArticlesSection({ articles, tip, page = false }: { articles: ArticleDto[]; tip: HealthTipDto | null; page?: boolean }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('');
  const topics = [...new Set(articles.map((a) => a.category.en))];
  const query = search.trim().toLowerCase();
  const found = articles.filter((a) => (!topic || a.category.en === topic) && (!query || `${a.title.en}\n${a.excerpt.en}`.toLowerCase().includes(query)));
  const shown = page ? found : articles.slice(0, 3);

  return (
    <Section
      id="articles"
      tone="cyan"
      page={page}
      label={t('articles.sectionLabel')}
      title={t('articles.heading')}
      subtitle={t('articles.subtitle')}
      action={!page && articles.length > 0 && { to: '/articles', label: t('articles.viewAll') }}
    >
      {tip && (
        <Reveal className="mb-8 rounded-3xl border border-teal-200 bg-teal-50 p-6 sm:p-8 flex flex-col sm:flex-row gap-5">
          <span className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center ${TONES.cyan.solid}`}><Lightbulb className="w-7 h-7" aria-hidden="true" /></span>
          <div className="space-y-1.5">
            <p className={`text-sm font-semibold ${TONES.cyan.text}`}>{t('tip.label')}</p>
            <h3 className="text-xl font-semibold text-[#0B3C49]">{pickLocalized(tip.title)}</h3>
            <p className="text-[#45606A] whitespace-pre-line">{pickLocalized(tip.body)}</p>
            <p className="text-sm text-[#45606A]">{t('articles.reviewedBy', { name: tip.reviewedBy.en })}</p>
            {tip.isDemo && <DemoContentLabel />}
          </div>
        </Reveal>
      )}
      {articles.length === 0 ? (
        <Notice title={t('articles.emptyTitle')} body={t('articles.emptyBody')} />
      ) : (
        <div className="space-y-8">
          {page && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#45606A] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('articles.searchPlaceholder')} aria-label={t('articles.searchPlaceholder')} className={FIELD} />
              </div>
              {topics.length > 1 && (
                <FilterChips label={t('departments.filterLabel')} options={[['', t('articles.allTopics')], ...topics.map((x): [string, string] => [x, x])]} value={topic} onChange={setTopic} />
              )}
            </div>
          )}
          {shown.length === 0 && <p role="status" className="text-[#45606A]">{t('articles.noMatch')}</p>}
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {shown.map((a, i) => (
              <Reveal as="li" key={a._id} delay={(i % 3) * 0.08}>
                <article className={`h-full overflow-hidden flex flex-col ${CARD} ${toneAt(i + 1).border}`}>
                  <span aria-hidden="true" className={`h-1.5 ${toneAt(i + 1).bar}`} />
                  {a.photo && <DepartmentPhoto department={a} sizes="(min-width: 1024px) 390px, 94vw" />}
                  <div className="flex-1 flex flex-col gap-3 p-6">
                    <p className="text-xs text-[#45606A]">
                      <span className={`font-semibold ${toneAt(i + 1).text}`}>{pickLocalized(a.category)}</span> · {t('articles.readMinutes', { minutes: a.readingMinutes })} · {formatKolkataDate(a.publishedAt)}
                    </p>
                    <h3 className="text-lg font-semibold text-[#0B3C49]">{pickLocalized(a.title)}</h3>
                    <p className="flex-1 text-sm leading-relaxed text-[#45606A]">{pickLocalized(a.excerpt)}</p>
                    {a.videoUrl && <p className="flex items-center gap-1.5 text-sm font-medium text-[#0B3C49]"><Play className="w-4 h-4" aria-hidden="true" />{t('articles.hasVideo')}</p>}
                    {a.isDemo && <span><DemoContentLabel /></span>}
                    <Link to={`/articles/${a.slug}`} aria-label={`${t('articles.read')}: ${a.title.en}`} className={`self-start py-1 text-sm font-semibold hover:underline ${toneAt(i + 1).text}`}>{t('articles.read')}</Link>
                  </div>
                </article>
              </Reveal>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
