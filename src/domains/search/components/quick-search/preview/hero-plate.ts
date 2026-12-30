/**
 * Typographic heroes of the studio and magazine previews.
 *
 * @module domains/search/components/quick-search/preview/hero-plate
 * @remarks
 * A studio with a logo shows it on a light tile and a magazine with one on
 * the logo plate; the rest are drawn from text: a monogram plate with the founding
 * year, and a hatched wordmark with the first serialized year.
 */
import { localizeTag } from '@search/utils/localize-row'
import { qsWords, qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { LOGO_ART_PLATE_CLASS } from '@components/entity-page/constants'
import { make, makePicture } from '@search/components/quick-search/dom'
import { QUICK_SEARCH_PREVIEW_WORDMARK_SIZES } from './constants'
import {
  findMeta,
  getOwnPreview,
  type QuickSearchPreview,
} from '@search/utils/preview-facts'
import { makeHeroAccentNote, makeHeroNote } from './hero-overlays'
import { makeTag } from '@search/components/quick-search/render/parts'
import type { QuickSearchRow } from '@search/utils/search-rows'

const withTag = (hero: HTMLElement, tag: string) => {
  const corner = make('span', 'absolute top-2 left-2')
  corner.append(makeTag(tag))
  hero.append(corner)
  return hero
}

/** Logo on a light tile: most logos are dark ink on transparency. */
const makeLogo = (
  url: string,
  size: string,
  plate = 'bg-neutral-50',
  hideOnError = false
) =>
  makePicture(
    url,
    `border-border-strong rounded-editorial border ${plate} [&>img]:object-contain ${size}`,
    320,
    true,
    hideOnError
  )

const makeStudioHero = (row: QuickSearchRow, preview?: QuickSearchPreview) => {
  const established =
    getOwnPreview('studios', preview)?.established ??
    findMeta(row, /^EST\. (.+)$/)
  const year = Number(/\d{4}/.exec(established ?? '')?.[0]) || undefined
  const hero = make(
    'div',
    'border-border bg-surface-raised rounded-editorial relative flex h-35 shrink-0 items-center gap-4 overflow-hidden border px-4'
  )
  hero.append(
    row.imageUrl
      ? makeLogo(row.imageUrl, 'size-26 shrink-0')
      : make(
          'span',
          'font-heading text-editorial-ink border-border-strong bg-surface-overlay rounded-editorial grid size-26 shrink-0 place-items-center border text-44 leading-none',
          row.title.charAt(0)
        )
  )
  const side = make('span', 'flex min-w-0 flex-1 flex-col items-end gap-1')
  if (year) {
    side.append(
      makeHeroNote(qsText().est),
      make(
        'span',
        'font-label text-on-surface text-34 leading-none',
        String(year)
      ),
      makeHeroAccentNote(
        format(qsText().years, { count: new Date().getFullYear() - year })
      )
    )
  }
  hero.append(side)
  return withTag(hero, localizeTag(qsWords(), row.tag ?? 'STUDIO'))
}

const makeMagazineHero = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) => {
  const size =
    QUICK_SEARCH_PREVIEW_WORDMARK_SIZES.find(
      ([max]) => row.title.length <= max
    )?.[1] ?? 'text-22'
  const hero = make(
    'div',
    'border-border rounded-editorial relative grid h-35 shrink-0 place-items-center overflow-hidden border bg-[repeating-linear-gradient(135deg,var(--color-brand-900)_0_1px,var(--color-brand-950)_1px_9px)] px-6'
  )
  const wordmark = make(
    'span',
    `font-heading text-editorial-ink line-clamp-2 text-center leading-none font-bold tracking-[-0.02em] break-words [text-shadow:3px_3px_0_var(--color-editorial-accent)] ${size}`,
    row.title
  )
  const drawn: HTMLElement[] = [wordmark]
  const firstYear = getOwnPreview('magazines', preview)?.firstYear
  if (firstYear) {
    const corner = make('span', 'absolute right-2.75 bottom-2.75')
    corner.append(makeHeroNote(format(qsText().since, { year: firstYear })))
    drawn.push(corner)
  }
  if (!row.imageUrl) {
    hero.append(...drawn)
    return withTag(hero, localizeTag(qsWords(), 'MAGAZINE'))
  }
  // The wordmark waits behind the logo and shows if the logo cannot load.
  const logo = makeLogo(
    row.imageUrl,
    'peer size-26',
    LOGO_ART_PLATE_CLASS,
    true
  )
  const fallback = make('span', 'hidden peer-[[hidden]]:contents')
  fallback.append(...drawn)
  hero.append(logo, fallback)
  return withTag(hero, localizeTag(qsWords(), row.tag ?? 'MAGAZINE'))
}

/** Plate hero of a company row. */
export const makePlateHero = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) =>
  row.type === 'studios'
    ? makeStudioHero(row, preview)
    : makeMagazineHero(row, preview)
