/**
 * Unlocks the covers of the manga gallery: by progress, one by one, or all.
 *
 * @module domains/manga/components/manga-media-gallery/script
 * @remarks
 * The server locks every cover but the first, so nothing is spoiled before
 * this runs (or without JS). Unlocking adds the cover to the image viewer,
 * which therefore never steps onto a locked one.
 */
import { readProgress } from '@manga/utils/manga-reading-plan'
import { VIEWER_GROUP } from './constants'
import { getReachedVolume } from './spoilers'
import type { ChapterVolume } from './types'

const ROOT = '[data-manga-gallery]'
const LOCKED = 'a[data-locked]'
const REVEAL_ALL = '[data-manga-gallery-reveal]'

const unlock = (cover: HTMLAnchorElement): void => {
  delete cover.dataset.locked
  cover.dataset.viewerGroup = VIEWER_GROUP
  cover.setAttribute('aria-label', cover.dataset.viewerTitle ?? '')
}

const getLocked = (root: HTMLElement): HTMLAnchorElement[] => [
  ...root.querySelectorAll<HTMLAnchorElement>(LOCKED),
]

const syncControls = (root: HTMLElement): void => {
  const controls = root.querySelector<HTMLElement>('[data-manga-gallery-lock]')
  if (controls) controls.hidden = getLocked(root).length === 0
}

const readChapterVolumes = (root: HTMLElement): ChapterVolume[] => {
  try {
    return JSON.parse(root.dataset.chapterVolumes ?? '[]') as ChapterVolume[]
  } catch {
    return []
  }
}

const unlockRead = (root: HTMLElement): void => {
  const reached = getReachedVolume(
    readChapterVolumes(root),
    readProgress(Number(root.dataset.malId))
  )
  getLocked(root)
    .filter((cover) => Number(cover.dataset.volume) <= reached)
    .forEach(unlock)
  syncControls(root)
}

const onClick = (event: MouseEvent): void => {
  if (!(event.target instanceof Element)) return
  const root = event.target.closest<HTMLElement>(ROOT)
  if (!root) return
  const cover = event.target.closest<HTMLAnchorElement>(LOCKED)
  if (cover) {
    event.preventDefault()
    unlock(cover)
  } else if (event.target.closest(REVEAL_ALL)) {
    getLocked(root).forEach(unlock)
    root.querySelector<HTMLElement>('a[data-viewer-group]')?.focus()
  } else return
  syncControls(root)
}

let disposeCurrent: (() => void) | undefined

/**
 * Applies the saved progress and installs the click listener.
 *
 * @remarks Idempotent: a second call replaces the first listener.
 */
export const initMangaGallery = (): void => {
  disposeCurrent?.()
  document.querySelectorAll<HTMLElement>(ROOT).forEach(unlockRead)
  // Capture: the ClientRouter would otherwise follow the image link first.
  document.addEventListener('click', onClick, { capture: true })
  disposeCurrent = () =>
    document.removeEventListener('click', onClick, { capture: true })
}
