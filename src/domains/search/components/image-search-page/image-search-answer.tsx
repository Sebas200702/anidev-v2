/**
 * The one large answer block of the result page (S26): poster, title, facts
 * and the watch action.
 *
 * @module domains/search/components/image-search-page/image-search-answer
 * @remarks
 * Cards carry no synopsis, so the block shows the facts line instead. The
 * scene layer adds "EP n · mm:ss" / Opening / Ending as an accent tag.
 */
import {
  formatSceneMoment,
  formatWatchMeta,
} from '../search-bar/image-search/format'
import { TAG_ACCENT_CLASS } from '../search-bar/image-search/constants'
import type {
  ImageSearchResult,
  ImageSearchSceneMeta,
} from '@search/schemas/image-search-schema'
import { IconPlayerPlayFilled } from '@tabler/icons-react'
import { buildCatalogHref } from '@utils/entity-route'
import { toSizedMediaUrl } from '@utils/media-variant'

type Card = ImageSearchResult['results'][number]

/** Poster draws at most 288 px wide: ask `/media` for 576 px. */
const POSTER_WIDTH = 576

/** Poster, title, facts, optional scene tag and the watch link. */
export function ImageSearchAnswer({
  card,
  scene,
}: {
  card: Card
  scene?: ImageSearchSceneMeta
}) {
  const href = buildCatalogHref('anime', card.malId, card.title)
  const meta = formatWatchMeta(card)
  return (
    <article className="bg-surface-raised border-border-strong rounded-editorial flex flex-col gap-5 border-2 p-4 sm:flex-row sm:p-5">
      <div className="border-border-strong bg-surface rounded-editorial aspect-2/3 w-40 shrink-0 self-center overflow-hidden border sm:w-52 sm:self-start lg:w-60">
        {card.imageUrl ? (
          <img
            src={toSizedMediaUrl(card.imageUrl, POSTER_WIDTH)}
            alt={card.altImageText || card.title}
            decoding="async"
            className="size-full object-cover"
          />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
        <p className="plate-label">Best match</p>
        <h2 className="font-heading text-on-surface text-2xl font-bold sm:text-3xl">
          {card.title}
        </h2>
        {card.titleEnglish && card.titleEnglish !== card.title ? (
          <p className="text-on-surface-muted text-sm">{card.titleEnglish}</p>
        ) : null}
        <p className="font-label text-on-surface-muted flex flex-wrap items-center gap-2 text-[11px] tracking-[0.08em] uppercase">
          {scene ? (
            <span className={TAG_ACCENT_CLASS}>{formatSceneMoment(scene)}</span>
          ) : null}
          {meta ? <span>{meta}</span> : null}
          {card.score ? <span>Score {card.score}</span> : null}
        </p>
        <a
          href={href}
          className="button-primary focus-visible:outline-focus mt-1 w-fit gap-2 focus-visible:outline-2"
        >
          <IconPlayerPlayFilled aria-hidden="true" className="size-4" />
          <span>Watch {card.title}</span>
        </a>
      </div>
    </article>
  )
}
