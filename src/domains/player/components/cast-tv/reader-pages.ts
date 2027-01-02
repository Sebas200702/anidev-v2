/**
 * The pages of the chapter on the TV: a box the moment one is asked for, the
 * page when it arrives, and the next ones fetched ahead.
 *
 * @module domains/player/components/cast-tv/reader-pages
 */
import type { TvChapter } from '@player/cast/protocol'
import { getPageMotion, resolveAnimation } from '@player/utils/manga-animation'
import { each, show, source } from './dom'

/** Share of the screen one press of up or down moves a strip. */
const SCROLL_STEP = 0.7

const fetched = new Map<string, HTMLImageElement>()
let drawn = ''
let wasZoomed = false
/** What was asked last: a load redraws that, never what it started with. */
let latest: [TvChapter, boolean, boolean, boolean?] | undefined
const redraw = () => latest && drawPages(...latest)

const pagesBox = () => document.querySelector<HTMLElement>('[data-tv-pages]')

/** @returns `false` at that end of the strip, where the page changes */
export const scrollPage = (to: 'up' | 'down') => {
  const box = pagesBox()
  if (!box) return false
  const left =
    to === 'down'
      ? box.scrollHeight - box.clientHeight - box.scrollTop
      : box.scrollTop
  if (left < 2) return false
  const by = box.clientHeight * SCROLL_STEP
  box.scrollBy({ top: to === 'down' ? by : -by, behavior: 'smooth' })
  return true
}

const prefetch = (urls: readonly string[]) => {
  for (const url of urls) {
    if (fetched.has(url)) continue
    const image = new Image()
    image.src = url
    fetched.set(url, image)
  }
  // Only what is around the reader is kept in the TV's memory.
  for (const url of [...fetched.keys()].slice(0, -8)) fetched.delete(url)
}

const enter = (chapter: TvChapter) => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const motion = getPageMotion(
    resolveAnimation(chapter.animation ?? 'none', still),
    chapter.step ?? 'next',
    chapter.isRtl ? 'rtl' : 'ltr'
  )
  if (!motion.durationMs) return
  pagesBox()?.animate(
    [
      { transform: motion.enterFrom, opacity: motion.enterFromOpacity },
      { transform: 'none', opacity: 1 },
    ],
    { duration: motion.durationMs, easing: 'ease-out' }
  )
}

/** Fits a strip or a zoomed page to the width; anything else to the height. */
const fit = (isStrip: boolean, isZoomed: boolean) => {
  const box = pagesBox()
  const wide = isZoomed ? '95%' : '60%'
  box?.classList.toggle('items-center', !isStrip)
  box?.classList.toggle('items-start', isStrip)
  box?.classList.toggle('overflow-y-hidden', isStrip)
  each('page', (node) => {
    const frame = node.closest('figure')
    for (const part of [frame, node]) {
      if (!part) continue
      part.style.height = isStrip ? 'auto' : ''
      part.style.width = isStrip ? wide : ''
      part.style.maxWidth = isStrip ? 'none' : ''
    }
    node.style.width = isStrip ? '100%' : ''
  })
}

export function drawPages(
  chapter: TvChapter,
  isTwoAsked: boolean,
  isTurning: boolean,
  isZoomed = false
) {
  latest = [chapter, isTwoAsked, isTurning, isZoomed]
  const isStrip = !!chapter.isVertical || isZoomed
  const isTwo = !isStrip && isTwoAsked && !!chapter.spreadUrl
  const first = chapter.isRtl && isTwo ? chapter.spreadUrl : chapter.pageUrl
  const second = chapter.isRtl ? chapter.pageUrl : chapter.spreadUrl
  fit(isStrip, isZoomed)
  source('page', first)
  source('spread', isTwo ? second : undefined)
  prefetch(chapter.ahead ?? [])
  const page = document.querySelector<HTMLImageElement>('[data-tv-page]')
  // A page fetched ahead shows at once, without flashing the box.
  const isFetched = !!fetched.get(chapter.pageUrl ?? '')?.complete
  const isLoading = !!page && !page.complete && !isFetched
  const isWaiting = !!chapter.pageUrl && (isTurning || isLoading)
  show('page-wait', isWaiting)
  for (const name of ['page', 'spread'])
    each(name, (node) => {
      node.style.opacity = isWaiting ? '0' : ''
    })
  if (isWaiting) {
    if (page) page.onload = page.onerror = redraw
    return
  }
  const key = `${chapter.pageUrl ?? ''} ${second ?? ''}`
  // In or out of the zoom, the page starts at its top.
  if (isZoomed !== wasZoomed) pagesBox()?.scrollTo(0, 0)
  wasZoomed = isZoomed
  if (key === drawn) return
  const isFirst = !drawn
  drawn = key
  pagesBox()?.scrollTo(0, 0)
  if (!isFirst) enter(chapter)
}
