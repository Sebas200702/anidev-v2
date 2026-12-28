/**
 * Small DOM builders shared by the quick-search row renderer.
 *
 * @module domains/search/components/quick-search/render/parts
 * @remarks
 * Every Tailwind class is written out in full here so the scanner emits it.
 * SVG markup is constant (never API text).
 */
import { qsCatalog } from '@search/components/quick-search/text'
import { qsText } from '@search/components/quick-search/text'
import { format } from '@shared/i18n/messages'
import { LOGO_ART_PLATE_CLASS } from '@components/entity-page/constants'
import {
  getStatusChipParts,
  getStatusMarkClass,
  STATUS_CHIP_CLASSES,
  STATUS_CROSS_GLYPH,
} from '@utils/status'
import { make, makePicture } from '@search/components/quick-search/dom'
import type {
  QuickSearchStream,
  QuickSearchThumb,
} from '@search/utils/search-rows'
import { ICON_PATHS, ROW_THUMB_CLASSES, STORE_ICONS } from './constants'

/** Drawing of an icon: stroked outline, or solid fill. */
export type IconStyle = 'outline' | 'filled'

const svg = (path: string, className: string, style: IconStyle) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" class="${className}" fill="${style === 'filled' ? 'currentColor' : 'none'}" stroke="${style === 'filled' ? 'none' : 'currentColor'}" stroke-width="1.75" stroke-linecap="square" stroke-linejoin="miter"><path d="${path}"/></svg>`

export const makeIcon = (
  path: string,
  className: string,
  style: IconStyle = 'outline'
) => {
  const holder = document.createElement('span')
  holder.innerHTML = svg(path, className, style)
  return holder.firstElementChild as SVGElement
}

/** `isLogoArt` puts a studio or magazine logo on its plate. */
export const makeThumb = (
  shape: QuickSearchThumb,
  imageUrl?: string,
  isLogoArt?: boolean,
  initials?: string
) => {
  const thumb = make(
    'span',
    `border-border-strong bg-surface shrink-0 overflow-hidden border ${ROW_THUMB_CLASSES[shape]}`
  )
  // Thumbs draw at most 48 px: ask /media for 2× that, blurred up.
  // Logo art brings its plate and takes it away when it cannot load.
  const frame = isLogoArt ? `size-full ${LOGO_ART_PLATE_CLASS}` : 'size-full'
  if (imageUrl || initials)
    thumb.append(
      makePicture(imageUrl ?? '', frame, 96, true, isLogoArt, initials)
    )
  return thumb
}

/** Status chip mirroring `StatusChip.astro`; `null` for unknown statuses. */
export const makeStatusChip = (raw?: string) => {
  const parts = getStatusChipParts(raw)
  if (!parts) return null
  const chip = make('span', STATUS_CHIP_CLASSES.root)
  chip.dataset.status = parts.status
  const mark = make(
    'span',
    getStatusMarkClass(parts),
    parts.mark === 'cross' ? STATUS_CROSS_GLYPH : ''
  )
  mark.setAttribute('aria-hidden', 'true')
  chip.append(
    mark,
    make('span', STATUS_CHIP_CLASSES.label, qsCatalog(parts.label))
  )
  return chip
}

/** Outlined role label (`MAIN`, `VOICE ACTOR`, `STUDIO`). */
export const makeTag = (label: string) =>
  make('span', `${STATUS_CHIP_CLASSES.root} text-on-surface`, label)

/** Store links + play button of a music row (outside the row link). */
export const makeMusicTrail = (
  title: string,
  streams: QuickSearchStream[] = [],
  audioUrl?: string
) => {
  const trail = make('span', 'flex shrink-0 items-center gap-1.5')
  for (const { provider, url } of streams) {
    const store = STORE_ICONS[provider]
    if (!store) continue
    const link = make('a', 'button-ghost size-8 p-0!')
    link.setAttribute('href', url)
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
    link.setAttribute(
      'aria-label',
      format(qsText().onStore, { title, store: store.name })
    )
    link.setAttribute('title', store.name)
    link.append(makeIcon(store.path, 'size-4.5'))
    trail.append(link)
  }
  if (audioUrl) {
    const play = make(
      'button',
      'group/play bg-editorial-accent hover:bg-brand-800 focus-visible:outline-focus ml-0.5 grid size-8 cursor-pointer place-items-center rounded-full text-on-brand transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40'
    )
    play.setAttribute('type', 'button')
    play.setAttribute('aria-label', format(qsText().play, { title }))
    play.setAttribute('aria-pressed', 'false')
    play.dataset.qsPlay = audioUrl
    play.dataset.qsTitle = title
    play.append(
      makeIcon(
        ICON_PATHS.play,
        'size-3.5 group-aria-pressed/play:hidden',
        'filled'
      ),
      makeIcon(
        ICON_PATHS.pause,
        'hidden size-3.5 group-aria-pressed/play:block',
        'filled'
      )
    )
    trail.append(play)
  }
  return trail
}
