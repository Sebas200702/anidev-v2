/**
 * RoomAnime — "From the anime" of the episode on, as the episode page draws it.
 *
 * @module domains/party/components/RoomNow/RoomAnime
 */
import type { AnimeEntityBlock } from '@anime/mappers/episode-page-blocks'
import { Picture } from '@components/picture/Picture'
import { SectionHeadingView } from '@components/section-heading/SectionHeadingView'
import { IconArrowRight, IconStarFilled } from '@tabler/icons-react'
import { clientText } from '@shared/i18n/translate/client'
import { catalogLabel } from '@shared/i18n/catalog/label'
import { pageLocale, readMessages } from '@shared/i18n/client'
import { localizeValueWith } from '@shared/i18n/format/value'

const localizeFact = (label: string): string => {
  const rank = /^Rank #(\d+)$/.exec(label)
  return rank
    ? clientText('Rank #{rank}', { rank: rank[1] })
    : localizeValueWith(pageLocale(), label, readMessages('catalog', {}))
}

export function RoomAnime({ entity }: Readonly<{ entity: AnimeEntityBlock }>) {
  return (
    <section
      aria-labelledby="party-anime"
      className="flex min-w-0 flex-col gap-4"
    >
      <SectionHeadingView
        headingId="party-anime"
        title={clientText('From the anime')}
        kanji="作品"
      />
      <div className="border-border bg-surface-raised rounded-editorial grid grid-cols-[5.75rem_minmax(0,1fr)] items-start gap-3.5 border p-4 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]">
        <span className="aspect-2/3 rounded-editorial overflow-hidden sm:row-span-3">
          {entity.imageUrl ? (
            <Picture
              imageUrl={entity.imageUrl}
              alt=""
              imageStyles="size-full object-cover"
            />
          ) : null}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h3 className="font-heading text-xl leading-snug font-bold">
            {entity.title}
          </h3>
          <p className="font-label text-on-surface-muted flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tracking-[0.14em] uppercase">
            {entity.meta.map((fact) => (
              <span
                key={fact.icon}
                className={
                  fact.icon === 'star'
                    ? 'text-warning inline-flex items-center gap-1.5 font-bold'
                    : undefined
                }
              >
                {fact.icon === 'star' ? (
                  <IconStarFilled aria-hidden="true" className="size-3.5" />
                ) : null}
                {localizeFact(fact.label)}
              </span>
            ))}
          </p>
        </div>
        <ul className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:col-start-2">
          {entity.genres.map((genre) => (
            <li
              key={genre}
              className="font-label border-border-strong bg-surface/50 rounded-editorial border px-2 text-11 leading-5 tracking-[0.06em] text-neutral-300"
            >
              {catalogLabel(readMessages('catalog', {}), genre)}
            </li>
          ))}
        </ul>
        <p className="col-span-2 line-clamp-3 text-sm leading-relaxed text-neutral-300 sm:col-span-1 sm:col-start-2">
          {entity.synopsis}
        </p>
        <a
          href={entity.href}
          className="button-tertiary col-span-2 sm:col-span-1 sm:col-start-3 sm:row-span-3 sm:row-start-1 sm:self-center"
        >
          {clientText('View anime')}
          <IconArrowRight aria-hidden="true" className="size-4" />
        </a>
      </div>
    </section>
  )
}
