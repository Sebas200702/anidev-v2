/**
 * Typographic heroes of the studio and magazine previews.
 *
 * @module shared/components/quick-search/preview-hero-plate
 * @remarks
 * Producers with a logo (`/media/studio/:id/logo`) show it on a light
 * tile; the rest are drawn from text: a monogram plate with the founding
 * year, and a hatched wordmark with the first serialized year.
 */
import { make } from './dom'
import { makePicture } from './picture-dom'
import { previewOf } from './preview-facts'
import { findMeta } from './preview-format'
import { makeHeroAccentNote, makeHeroNote } from './preview-hero-overlays'
import type { QuickSearchPreview } from './preview-types'
import { makeTag } from './render-parts'
import type { QuickSearchRow } from './types'

const withTag = (hero: HTMLElement, tag: string) => {
  const corner = make('span', 'absolute top-2 left-2')
  corner.append(makeTag(tag))
  hero.append(corner)
  return hero
}

/** Logo on a light tile: most logos are dark ink on transparency. */
const makeLogo = (url: string, size: string) =>
  makePicture(
    url,
    `border-border-strong rounded-editorial border bg-neutral-50 shadow-[3px_3px_0_0_var(--color-editorial-accent)] [&>img]:object-contain ${size}`,
    320
  )

const makeStudioHero = (row: QuickSearchRow, preview?: QuickSearchPreview) => {
  const established =
    previewOf('studios', preview)?.established ?? findMeta(row, /^EST\. (.+)$/)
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
          'font-heading text-editorial-ink border-border-strong bg-surface-overlay rounded-editorial grid size-26 shrink-0 place-items-center border text-[44px] leading-none shadow-[3px_3px_0_0_var(--color-editorial-accent)]',
          row.title.charAt(0)
        )
  )
  const side = make('span', 'flex min-w-0 flex-1 flex-col items-end gap-1')
  if (year) {
    side.append(
      makeHeroNote('Est.'),
      make(
        'span',
        'font-label text-on-surface text-[34px] leading-none',
        String(year)
      ),
      makeHeroAccentNote(`${new Date().getFullYear() - year} years`)
    )
  }
  hero.append(side)
  return withTag(hero, row.tag ?? 'STUDIO')
}

const WORDMARK_SIZES = [
  [6, 'text-[64px]'],
  [10, 'text-[44px]'],
  [16, 'text-[30px]'],
] as const

const makeMagazineHero = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) => {
  const size =
    WORDMARK_SIZES.find(([max]) => row.title.length <= max)?.[1] ??
    'text-[22px]'
  const hero = make(
    'div',
    'border-border rounded-editorial relative grid h-35 shrink-0 place-items-center overflow-hidden border bg-[repeating-linear-gradient(135deg,var(--color-brand-900)_0_1px,var(--color-brand-950)_1px_9px)] px-6'
  )
  if (row.imageUrl) {
    hero.append(makeLogo(row.imageUrl, 'size-26'))
    return withTag(hero, row.tag ?? 'MAGAZINE')
  }
  hero.append(
    make(
      'span',
      `font-heading text-editorial-ink line-clamp-2 text-center leading-none font-bold tracking-[-0.02em] break-words [text-shadow:3px_3px_0_var(--color-editorial-accent)] ${size}`,
      row.title
    )
  )
  const firstYear = previewOf('magazines', preview)?.firstYear
  if (firstYear) {
    const corner = make('span', 'absolute right-2.75 bottom-2.75')
    corner.append(makeHeroNote(`Since ${firstYear}`))
    hero.append(corner)
  }
  return withTag(hero, 'MAGAZINE')
}

/** Plate hero of a company row. */
export const makePlateHero = (
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) =>
  row.type === 'studios'
    ? makeStudioHero(row, preview)
    : makeMagazineHero(row, preview)
