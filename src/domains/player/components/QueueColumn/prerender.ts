/**
 * Static first paint of the queue, before the shell hydrates.
 *
 * @module domains/player/components/QueueColumn/prerender
 * @remarks
 * The server cannot know the saved queue, and the React island needs its
 * bundle before it can render the column. This reads the same snapshot
 * synchronously from a tiny script and paints the "Up next" rows into the
 * page's `[data-player-queue]` slot; `QueueColumn` removes them in the layout
 * effect of its first commit, so the swap never shows a blank frame.
 */
import { readQueueSnapshot } from '@player/services/persistence'
import type { QueueState } from '@player/types'
import { getQueueRows } from './helpers'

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

const renderRow = ({
  uid,
  title,
  label,
  artworkUrl,
}: ReturnType<typeof getQueueRows>['upcoming'][number]): string => {
  const cover = artworkUrl
    ? `<img src="${escapeHtml(artworkUrl)}" alt="" decoding="async" class="size-full object-cover">`
    : ''
  return `<li data-queue-prerender-row="${escapeHtml(uid)}"><div class="flex items-center gap-3 rounded-editorial border border-transparent p-2"><span class="bg-neutral-900 relative grid h-[54px] w-[54px] shrink-0 place-items-center overflow-hidden rounded-editorial">${cover}</span><span class="flex min-w-0 flex-col gap-1"><span class="font-label truncate text-[11px] tracking-[0.16em] text-neutral-400 uppercase">${escapeHtml(label)}</span><span class="truncate text-sm text-neutral-200">${escapeHtml(title)}</span></span></div></li>`
}

/** Markup of the upcoming rows of `queue`, empty when nothing is queued. */
export const renderQueuePrerender = (queue: QueueState): string => {
  const { upcoming } = getQueueRows(queue)
  if (upcoming.length === 0) return ''
  return `<div data-queue-prerender class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1"><h3 class="font-label text-[10px] tracking-[0.2em] text-neutral-400 uppercase">Up next · ${upcoming.length}</h3><ul class="flex flex-col gap-1">${upcoming.map(renderRow).join('')}</ul></div>`
}

/** Paints the saved queue into an empty queue slot of the current page. */
export const paintQueuePrerender = (): void => {
  const slot = document.querySelector<HTMLElement>('[data-player-queue]')
  if (!slot || slot.childElementCount > 0) return
  const queue = readQueueSnapshot()?.queue
  if (queue) slot.innerHTML = renderQueuePrerender(queue)
}

/** Drops the static rows once the live column replaces them. */
export const removeQueuePrerender = (slot: ParentNode): void => {
  for (const node of slot.querySelectorAll(PRERENDER_SELECTOR)) node.remove()
}
