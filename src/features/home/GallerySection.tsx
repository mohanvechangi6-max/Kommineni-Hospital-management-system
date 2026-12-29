import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Footprints, ImageIcon, Rotate3d, X } from 'lucide-react';
import type { GalleryItemDto, HospitalSettingsDto } from '../../services/api';
import { pickLocalized } from '../../utils/format';
import { toneAt } from '../../utils/tones';
import { Reveal } from '../../components/Reveal';
import { BTN_PRIMARY, FilterChips, Section } from '../../components/ui';

const CATEGORIES = ['building', 'reception', 'waiting', 'consultation', 'rooms', 'diagnostics', 'equipment', 'infrastructure'] as const;
const ROUND = 'w-11 h-11 shrink-0 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer';

export function GallerySection({ items, settings, page = false }: { items: GalleryItemDto[]; settings: HospitalSettingsDto; page?: boolean }) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState(0);
  // In the order a visitor would walk through the hospital.
  const route = [...items].sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
  const found = route.filter((i) => !category || i.category === category);
  const shown = page ? found : found.slice(0, 6);
  const show = (i: number) => {
    setOpen(i);
    dialog.current?.showModal();
  };
  const used = CATEGORIES.filter((c) => items.some((i) => i.category === c));
  const current = shown[open];
  const step = (by: number) => setOpen((open + by + shown.length) % shown.length);

  return (
    <Section
      id="gallery"
      tone="teal"
      page={page}
      label={t('gallery.sectionLabel')}
      title={t('gallery.heading')}
      subtitle={t('gallery.subtitle')}
      action={!page && items.length > 6 && { to: '/gallery', label: t('gallery.viewAll') }}
    >
      <div className="space-y-6">
        {page && used.length > 1 && (
          <FilterChips
            label={t('departments.filterLabel')}
            options={[['', t('gallery.filterAll')], ...used.map((c): [string, string] => [c, t(`gallery.categories.${c}`)])]}
            value={category}
            onChange={setCategory}
          />
        )}
        <ul className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {items.length === 0
            ? CATEGORIES.map((c, i) => (
                <Reveal as="li" key={c} delay={(i % 3) * 0.08}>
                  <div className={`${toneAt(i).border} ${toneAt(i).soft} aspect-[4/3] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 p-3 text-center`}>
                    <ImageIcon className={`w-8 h-8 ${toneAt(i).text}`} aria-hidden="true" />
                    <p className="font-semibold text-[#0B3C49]">{t(`gallery.categories.${c}`)}</p>
                    <p className="text-xs text-[#45606A]">{t('gallery.pending')}</p>
                  </div>
                </Reveal>
              ))
            : shown.map((item, i) => (
                <Reveal as="li" key={item._id} delay={(i % 3) * 0.08}>
                  <button
                    type="button"
                    onClick={() => show(i)}
                    className="group relative block w-full aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer"
                  >
                    <img
                      src={item.photo.srcSmall}
                      alt={pickLocalized(item.photo.alt) ?? ''}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B3C49]/90 to-transparent px-4 pt-10 pb-3 text-left text-sm font-medium text-white">
                      {pickLocalized(item.name)}
                      {!item.photo.isHospital && ` (${t('departments.illustrative')})`}
                    </span>
                  </button>
                </Reveal>
              ))}
        </ul>
        <div className="flex flex-wrap gap-3">
        {shown.length > 1 && (
          <button type="button" onClick={() => show(0)} className={BTN_PRIMARY}>
            <Footprints className="w-5 h-5" aria-hidden="true" />
            {t('gallery.walk')}
          </button>
        )}
        {settings.virtualTourUrl && (
          <a href={settings.virtualTourUrl} target="_blank" rel="noreferrer" className={BTN_PRIMARY}>
            <Rotate3d className="w-5 h-5" aria-hidden="true" />
            {t('gallery.tour')}
          </a>
        )}
        </div>
      </div>
      <dialog
        ref={dialog}
        aria-label={current ? (pickLocalized(current.name) ?? '') : t('gallery.heading')}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        className="m-auto w-[min(1100px,94vw)] max-w-none rounded-2xl bg-[#0B3C49] text-white backdrop:bg-black/75"
      >
        {current && (
          <figure>
            <img src={current.photo.src} alt={pickLocalized(current.photo.alt) ?? ''} className="w-full max-h-[76vh] object-contain" />
            <figcaption className="flex items-center gap-2 p-3">
              <span className="flex-1 px-2 text-sm">
                {pickLocalized(current.name)}
                {!current.photo.isHospital && ` (${t('departments.illustrative')})`}
              </span>
              <button type="button" aria-label={t('gallery.previous')} onClick={() => step(-1)} className={ROUND}><ChevronLeft className="w-5 h-5" /></button>
              <button type="button" aria-label={t('gallery.next')} onClick={() => step(1)} className={ROUND}><ChevronRight className="w-5 h-5" /></button>
              <button type="button" aria-label={t('gallery.close')} onClick={() => dialog.current?.close()} className={ROUND}><X className="w-5 h-5" /></button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </Section>
  );
}
