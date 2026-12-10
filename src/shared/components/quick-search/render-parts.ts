/**
 * Small DOM builders shared by the quick-search row renderer.
 *
 * @module shared/components/quick-search/render-parts
 * @remarks
 * Every Tailwind class is written out in full here so the scanner emits it.
 * SVG markup is constant (never API text).
 */
import {
  getStatusChipParts,
  getStatusMarkClass,
  STATUS_CHIP_CLASSES,
  STATUS_CROSS_GLYPH,
} from '@utils/status'
import { make } from './dom'
import { makePicture } from './picture-dom'
import type { QuickSearchStream, QuickSearchThumb } from './types'

const svg = (path: string, className: string, filled = false) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" class="${className}" fill="${filled ? 'currentColor' : 'none'}" stroke="${filled ? 'none' : 'currentColor'}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`

export const ICON_PATHS = {
  star: 'M12 17.75l-6.172 3.245l1.179-6.873l-5-4.867l6.9-1l3.086-6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z',
  play: 'M6 4v16a1 1 0 0 0 1.524 .852l13-8a1 1 0 0 0 0-1.704l-13-8a1 1 0 0 0-1.524 .852z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  chevron: 'M9 6l6 6l-6 6',
}

export const STORE_ICONS: Record<string, { name: string; path: string }> = {
  spotify: {
    name: 'Spotify',
    path: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 11.973c2.5-1.473 5.5-.973 7.5 .527M9 15c1.5-1 4-1 5 .5M7 9c2-1 6-2 10 .5',
  },
  apple: {
    name: 'Apple Music',
    path: 'M8.286 7.008c-3.216 0-4.286 3.23-4.286 5.92c0 3.229 2.143 8.072 4.286 8.072c1.165-.05 1.799-.538 3.214-.538c1.406 0 1.607 .538 3.214 .538s4.286-3.229 4.286-5.382c-.03-.011-2.649-.434-2.679-3.23c-.02-2.335 2.589-3.179 2.679-3.228c-1.096-1.606-3.162-2.075-3.75-2.152c-1.535-.155-2.729 .807-3.214 .807c-.493 0-1.607-.807-3.75-.807zM12 4a2 2 0 0 0 2-2a2 2 0 0 0-2 2',
  },
  amazon: {
    name: 'Amazon Music',
    path: 'M17 12.5a15.198 15.198 0 0 1-7.37 1.44a14.62 14.62 0 0 1-6.63-2.94M19.5 15c.907-1.411 1.451-3.323 1.5-5c-1.197-.773-2.577-.935-4-1',
  },
}

const THUMB_CLASSES: Record<QuickSearchThumb, string> = {
  poster: 'h-14 w-10 rounded-editorial',
  book: 'h-14 w-10 rounded-editorial border-l-4 border-l-neutral-600',
  square: 'size-12 rounded-md',
  round: 'size-12 rounded-full',
  logo: 'size-12 rounded-editorial bg-neutral-50 [&_img]:object-contain',
}

export const makeIcon = (path: string, className: string, filled = false) => {
  const holder = document.createElement('span')
  holder.innerHTML = svg(path, className, filled)
  return holder.firstElementChild as SVGElement
}

export const makeThumb = (shape: QuickSearchThumb, imageUrl?: string) => {
  const thumb = make(
    'span',
    `border-border-strong bg-surface shrink-0 overflow-hidden border ${THUMB_CLASSES[shape]}`
  )
  // Thumbs draw at most 48 px: ask /media for 2× that, blurred up.
  if (imageUrl) thumb.append(makePicture(imageUrl, 'size-full', 96))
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
  chip.append(mark, make('span', STATUS_CHIP_CLASSES.label, parts.label))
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
    link.setAttribute('aria-label', `${title} on ${store.name}`)
    link.setAttribute('title', store.name)
    link.append(makeIcon(store.path, 'size-4.5'))
    trail.append(link)
  }
  if (audioUrl) {
    const play = make(
      'button',
      'group/play bg-editorial-accent hover:bg-brand-600 focus-visible:outline-focus ml-0.5 grid size-8 cursor-pointer place-items-center rounded-full text-neutral-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40'
    )
    play.setAttribute('type', 'button')
    play.setAttribute('aria-label', `Play ${title}`)
    play.setAttribute('aria-pressed', 'false')
    play.dataset.qsPlay = audioUrl
    play.append(
      makeIcon(
        ICON_PATHS.play,
        'size-3.5 group-aria-pressed/play:hidden',
        true
      ),
      makeIcon(
        ICON_PATHS.pause,
        'hidden size-3.5 group-aria-pressed/play:block',
        true
      )
    )
    trail.append(play)
  }
  return trail
}
