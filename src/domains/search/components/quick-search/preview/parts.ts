/**
 * Small DOM builders of the quick-search preview panel.
 *
 * @module domains/search/components/quick-search/preview/parts
 * @remarks
 * Every Tailwind class is spelled out in full so the scanner emits it. The
 * panel is `aria-hidden` (the row carries the same facts), so its links and
 * buttons stay out of the tab order (`tabindex=-1`).
 */
import { make, makePicture } from '@search/components/quick-search/dom'
import {
  QUICK_SEARCH_PREVIEW_CHIP,
  QUICK_SEARCH_PREVIEW_GENRE_LIMIT,
  QUICK_SEARCH_PREVIEW_STRIP_IMAGES,
} from './constants'
import type { StripShape } from './types'
import { ICON_PATHS } from '@search/components/quick-search/render/constants'
import { makeIcon } from '@search/components/quick-search/render/parts'

/** Link kept out of the tab order. */
export const makeLink = (href: string, className: string) => {
  const link = make('a', className) as HTMLAnchorElement
  link.setAttribute('href', href)
  link.setAttribute('tabindex', '-1')
  return link
}

/**
 * Lazy, decorative image with the blur-up placeholder ({@link makePicture});
 * `width` trims the download to the slot.
 */
export const makeImage = (
  src: string,
  className: string,
  width?: number,
  hasPlaceholder = true
) => makePicture(src, className, width, hasPlaceholder)

/** Plate label followed by a hairline. */
export const makeSection = (label: string) => {
  const section = make('div', 'flex shrink-0 items-center gap-2.5')
  section.append(
    make('span', 'plate-label text-10', label),
    make('span', 'bg-border h-px flex-1')
  )
  return section
}

/** Text clamped to three lines (synopsis, about). */
export const makeClamp = (text: string) =>
  make(
    'p',
    'text-on-surface-muted m-0 line-clamp-3 shrink-0 text-13 leading-[1.45]',
    text
  )

/** Genre chips; the overflow collapses into a `+N` chip. */
export const makeChips = (labels: string[]) => {
  const chips = make('div', 'flex shrink-0 flex-wrap gap-1.5')
  const shown = labels.slice(0, QUICK_SEARCH_PREVIEW_GENRE_LIMIT)
  for (const label of shown)
    chips.append(make('span', QUICK_SEARCH_PREVIEW_CHIP, label))
  const rest = labels.length - shown.length
  if (rest > 0)
    chips.append(make('span', QUICK_SEARCH_PREVIEW_CHIP, `+${rest}`))
  return chips
}

/** One item of a three-column strip. */
export interface StripItem {
  href: string
  imageUrl: string
  label: string
  caption?: string | null
}

/** Three linked thumbnails with a caption (appearances, works, roles). */
export const makeStrip = (items: StripItem[], shape: StripShape) => {
  const strip = make('div', 'grid shrink-0 grid-cols-3 gap-2.5')
  for (const { href, imageUrl, label, caption } of items) {
    const isRound = shape === 'round'
    const link = makeLink(
      href,
      `flex min-w-0 flex-col gap-1 text-neutral-200 hover:text-on-surface ${isRound ? 'items-center text-center' : ''}`
    )
    link.append(
      makeImage(imageUrl, QUICK_SEARCH_PREVIEW_STRIP_IMAGES[shape], 112),
      make('span', 'max-w-full truncate text-11 leading-[1.3]', label)
    )
    if (caption)
      link.append(
        make(
          'span',
          'plate-label max-w-full truncate text-10 tracking-[0.1em]',
          caption
        )
      )
    strip.append(link)
  }
  return strip
}

/** Placeholder lines while the extras load. */
export const makeSkeleton = () => {
  const lines = make('div', 'flex shrink-0 flex-col gap-2 pt-1')
  lines.dataset.qspSkeleton = ''
  for (const width of ['w-full', 'w-11/12', 'w-2/3'])
    lines.append(
      make(
        'span',
        `bg-surface-overlay rounded-editorial h-3 motion-safe:animate-pulse ${width}`
      )
    )
  return lines
}

/** Play/pause glyph pair driven by the `group/play` `aria-pressed` state. */
export const makePlayIcons = (size: string) => [
  makeIcon(ICON_PATHS.play, `${size} group-aria-pressed/play:hidden`, 'filled'),
  makeIcon(
    ICON_PATHS.pause,
    `hidden ${size} group-aria-pressed/play:block`,
    'filled'
  ),
]

/** Right chevron of a linked row. */
export const makeChevron = () =>
  makeIcon(ICON_PATHS.chevron, 'text-on-surface-subtle size-4 shrink-0')
