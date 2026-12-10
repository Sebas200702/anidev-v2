/**
 * Image hero of the quick-search preview panel.
 *
 * @module shared/components/quick-search/preview-hero
 * @remarks
 * The cover (or portrait) sits on a blurred copy of itself; status, score
 * and counts are overlaid in the corners. Studios and magazines have no
 * usable image, so they get a typographic plate ({@link makePlateHero}).
 */
import { make } from './dom'
import { previewOf } from './preview-facts'
import { getHeroNotes, makeMusicPlay, makeScore } from './preview-hero-overlays'
import { makePlateHero } from './preview-hero-plate'
import { makeImage } from './preview-parts'
import type { QuickSearchPreview } from './preview-types'
import { makeStatusChip, makeTag } from './render-parts'
import type { QuickSearchRow } from './types'

const HERO =
  'border-border bg-surface-raised rounded-editorial relative h-36 shrink-0 [@media(max-height:820px)]:h-30 overflow-hidden border'

const SHADOW = 'shadow-[3px_3px_0_0_var(--color-editorial-accent)]'

const IMAGES: Record<'poster' | 'book' | 'disc' | 'cover', string> = {
  poster: `border-border-strong bg-surface-overlay rounded-editorial absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15 ${SHADOW}`,
  book: `border-border-strong bg-surface-overlay rounded-editorial absolute bottom-2.75 left-2.75 h-30.5 w-20.5 border border-l-4 border-l-neutral-600 object-cover [@media(max-height:820px)]:h-22.5 [@media(max-height:820px)]:w-15 ${SHADOW}`,
  disc: `bg-surface-overlay absolute top-1/2 left-1/2 size-26 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neutral-600 object-cover [@media(max-height:820px)]:size-20 ${SHADOW}`,
  cover: `border-border-strong bg-surface-overlay absolute top-2.75 left-2.75 size-30.5 rounded-md border object-cover [@media(max-height:820px)]:size-22.5 ${SHADOW}`,
}

const corner = (position: 'tl' | 'tr' | 'br', ...children: Node[]) => {
  const classes = {
    tl: 'absolute top-2.75 left-2.75',
    tr: 'absolute top-2.75 right-2.75',
    br: 'absolute right-2.75 bottom-2.75 flex flex-col items-end gap-0.5',
  }
  const box = make('span', classes[position])
  box.append(...children)
  return box
}

/** Hero of the row, upgraded to the large image once the extras load. */
export const makeHero = (row: QuickSearchRow, preview?: QuickSearchPreview) => {
  if (row.type === 'studios' || row.type === 'magazines')
    return makePlateHero(row, preview)
  const large = preview && 'imageUrl' in preview ? preview.imageUrl : null
  const small = row.imageUrl ?? large
  const hero = make('div', HERO)
  if (!small) return decorate(hero, row, preview)
  const shape =
    row.type === 'music'
      ? 'cover'
      : row.thumb === 'round'
        ? 'disc'
        : row.thumb === 'book'
          ? 'book'
          : 'poster'
  hero.append(
    makeImage(
      small,
      'absolute inset-0 size-full scale-125 object-cover blur-[14px] brightness-[.38] saturate-[1.3]'
    ),
    makeImage(small, IMAGES[shape])
  )
  // The small image already on screen stays under the large one while it loads,
  // so the overlay has no background of its own.
  if (large && large !== small)
    hero.append(
      makeImage(
        large,
        IMAGES[shape].replace('bg-surface-overlay ', ''),
        undefined,
        false
      )
    )
  return decorate(hero, row, preview)
}

const decorate = (
  hero: HTMLElement,
  row: QuickSearchRow,
  preview?: QuickSearchPreview
) => {
  const chip = makeStatusChip(row.status)
  const sequence = previewOf('music', preview)?.sequence
  if (chip) hero.append(corner('tr', chip))
  if (row.badge)
    hero.append(
      corner(
        'tr',
        make(
          'span',
          'font-label bg-editorial-accent rounded-editorial block px-1.5 py-0.5 text-[11px] font-bold tracking-[0.2em] text-neutral-50',
          sequence ? `${row.badge} ${sequence}` : row.badge
        )
      )
    )
  const tag = row.tag ?? (row.type === 'artists' ? 'ARTIST' : undefined)
  if (tag) hero.append(corner('tl', makeTag(tag)))
  if (row.type === 'music') hero.append(...makeMusicPlay(row))
  const notes = getHeroNotes(row, preview)
  if (row.score || notes.length)
    hero.append(
      corner('br', ...(row.score ? [makeScore(row.score)] : []), ...notes)
    )
  return hero
}
