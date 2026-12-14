/**
 * Static markup of the "Up next" rows (server and pre-hydration client).
 *
 * @module domains/player/components/QueueColumn/markup
 * @remarks
 * Pure string builders with no browser or storage access, so the chapter
 * route can render the same rows into its first HTML.
 */
import type { MediaItem } from '@player/types'
import { toUpcomingRows } from './helpers'
import type { QueueRowData } from './QueueRow'
import { getQueueThumbWidthClass } from './thumb-size'

/** Marker of the static markup, removed by the live column. */
export const PRERENDER_SELECTOR = '[data-queue-prerender]'

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char)

export const renderRow = ({
  uid,
  title,
  label,
  kind,
  artworkUrl,
}: QueueRowData): string => {
  const cover = artworkUrl
    ? `<img src="${escapeHtml(artworkUrl)}" alt="" decoding="async" class="size-full object-cover">`
    : ''
  return `<li data-queue-prerender-row="${escapeHtml(uid)}"><div class="flex items-center gap-3 rounded-editorial border border-transparent p-2"><span class="bg-neutral-900 relative grid h-[54px] ${getQueueThumbWidthClass(kind)} shrink-0 place-items-center overflow-hidden rounded-editorial">${cover}</span><span class="flex min-w-0 flex-col gap-1"><span class="font-label truncate text-[11px] tracking-[0.16em] text-neutral-400 uppercase">${escapeHtml(label)}</span><span class="truncate text-sm text-neutral-200">${escapeHtml(title)}</span></span></div></li>`
}

/** Markup of `rows`, empty when there are none. */
export const renderGroup = (
  title: string,
  rows: readonly QueueRowData[]
): string =>
  rows.length === 0
    ? ''
    : `<h3 class="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">${escapeHtml(title)}</h3><ul class="flex flex-col gap-1">${rows.map(renderRow).join('')}</ul>`

/** Wraps prerendered groups in the scroller the live column replaces. */
export const wrapPrerender = (html: string): string =>
  html
    ? `<div data-queue-prerender class="scrollbar-plain flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">${html}</div>`
    : ''

export const renderUpcomingRows = (rows: readonly QueueRowData[]): string =>
  wrapPrerender(renderGroup(`Up next · ${rows.length}`, rows))

/** Markup of the rows of `items`, in order. */
export const renderUpcomingItems = (items: readonly MediaItem[]): string =>
  renderUpcomingRows(toUpcomingRows(items))
