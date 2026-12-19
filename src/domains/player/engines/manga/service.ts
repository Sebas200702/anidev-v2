/**
 * Paged manga engine implementing the F0 {@link MediaEngine} contract.
 *
 * @module domains/player/engines/manga/service
 * @remarks
 * Position is the page index, duration the page count. The chapter ends only
 * past the last page. Page URLs live here only, never in the queue item.
 */
import { initImageRetry } from '@manga/components/manga-reader/image-retry'
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type {
  EngineEvent,
  EngineLoadOptions,
  EngineSnapshot,
  EngineStatus,
  MangaItem,
  MediaEngine,
} from '@player/types'
import { MANGA_CAPABILITIES } from './constants'
import {
  openChapter,
  saveChapterProgress,
  snapshotOf,
  stepWithReading,
} from './open-chapter'
import { EngineEmitter } from './emitter'
import { resolveLanguageSwitch } from './language'
import { clampPage } from './navigation'
import { PagePreloader } from './preload'
import { ReadingSettings, withPageSize } from './reading'
import type { MangaEngineDeps } from './types'

/** Reader engine over an abstract {@link MangaSource}. */
export class MangaEngine implements MediaEngine<MangaItem> {
  readonly kind = 'manga'
  readonly capabilities = MANGA_CAPABILITIES
  protected readonly events = new EngineEmitter()
  private readonly preloader: PagePreloader
  protected ref: ChapterRef | null = null
  protected pages: MangaPage[] = []
  private position = 0
  private chapterNumber: number | null = null
  private status: EngineStatus = 'idle'
  readonly reading: ReadingSettings

  constructor(protected readonly deps: MangaEngineDeps) {
    this.reading = new ReadingSettings(deps.mangaType)
    this.preloader = new PagePreloader(deps.preloadImage)
  }

  async load(item: MangaItem, options: EngineLoadOptions): Promise<void> {
    this.status = 'loading'
    const opened = await openChapter(this.deps, item, options)
    if (!opened) return
    this.ref = opened.ref
    this.pages = opened.pages
    this.chapterNumber = opened.chapterNumber
    this.position = opened.position
    this.status = 'ready'
    this.preloader.sync(this.pages, this.position)
    this.events.emit({ type: 'ready' })
  }

  async play(): Promise<void> {
    if (this.status !== 'idle' && this.status !== 'loading')
      this.status = 'playing'
  }

  pause(): void {
    if (this.status === 'playing') this.status = 'paused'
  }

  seek(page: number): void {
    this.moveTo(clampPage(Math.round(page), this.pages.length))
  }

  /** Steps forward a page (a spread in double mode); past the last page ends. */
  next(): void {
    const target = this.step(1)
    if (target !== null) {
      this.moveTo(target)
    } else if (this.pages.length > 0) {
      this.status = 'ended'
      this.events.emit({ type: 'ended' })
    }
  }

  /** Steps back a page (a spread in double mode). */
  previous(): void {
    const target = this.step(-1)
    if (target !== null) this.moveTo(target)
  }

  setVolume(): void {
    // Pages carry no sound.
  }

  setRate(): void {
    // Pages have no playback rate.
  }

  /** Records a page's real size so wide pages are found in double mode. */
  reportPageSize(index: number, width: number, height: number): void {
    withPageSize(this.pages, index, width, height)
  }

  /** Same chapter number in `language`, keeping the page; `null` if none. */
  async switchLanguage(language: string): Promise<ChapterRef | null> {
    if (!this.ref) return null
    const { source } = this.deps
    const next = await resolveLanguageSwitch(source, this.ref, language)
    if (!next) return null
    this.ref = next.ref
    this.pages = next.pages
    this.moveTo(clampPage(this.position, this.pages.length))
    return next.ref
  }

  getSnapshot(): EngineSnapshot {
    return snapshotOf(this.position, this.pages.length, this.status)
  }

  subscribe(listener: (event: EngineEvent) => void): () => void {
    return this.events.subscribe(listener)
  }

  attach(surface: HTMLElement): void {
    initImageRetry(surface)
  }

  destroy(): void {
    this.preloader.clear()
    this.events.clear()
    this.pages = []
    this.status = 'idle'
  }

  private step(delta: 1 | -1): number | null {
    return stepWithReading(this.reading, this.pages, this.position, delta)
  }

  private moveTo(page: number): void {
    if (this.status === 'ended') this.status = 'paused'
    this.position = page
    const { deps, ref, pages, chapterNumber } = this
    saveChapterProgress(deps, ref, page, pages.length, chapterNumber)
    this.preloader.sync(this.pages, page)
    this.events.emit({ type: 'timeupdate' })
  }
}
