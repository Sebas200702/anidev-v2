/**
 * Keeps the pages around the reader loaded and releases the rest.
 *
 * @module domains/player/engines/manga/preload/service
 */
import type { MangaPage } from '@player/manga-sources'
import { diffWindow, preloadWindow } from './util'

const browserPreload = (url: string): (() => void) => {
  if (!url || typeof Image === 'undefined') return () => {}
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  return () => {
    image.src = ''
  }
}

/** Holds one release callback per preloaded page. */
export class PagePreloader {
  private readonly held = new Map<number, () => void>()

  constructor(
    private readonly preload: (url: string) => () => void = browserPreload
  ) {}

  /** Loads pages entering the window around `position`, releases the rest. */
  sync(pages: readonly MangaPage[], position: number): void {
    const next = preloadWindow(position, pages.length)
    const { load, release } = diffWindow([...this.held.keys()], next)
    for (const index of release) {
      this.held.get(index)?.()
      this.held.delete(index)
    }
    for (const index of load) {
      const page = pages.find((candidate) => candidate.index === index)
      if (page?.url) this.held.set(index, this.preload(page.url))
    }
  }

  /** Releases every held page. */
  clear(): void {
    for (const release of this.held.values()) release()
    this.held.clear()
  }
}
