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
import { parseChapterNumber } from './progress/chapter-number'
import { EngineEmitter } from './emitter'
import { resolveLanguageSwitch } from './language'
import { clampPage, stepPosition } from './navigation'
import { PagePreloader, bufferedPages } from './preload'
import { ReadingSettings, buildSpreads, withPageSize } from './reading'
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
    const { mangaId, chapterId, language } = item.payload
    const opened = { mangaId, chapterId, language }
    this.status = 'loading'
    const pages = await this.deps.source.getPages(opened)
    if (options.signal.aborted) return
    // Progress, context and language switches follow the stored chapter.
    const ref = this.deps.source.getStoredRef?.(opened) ?? opened
    this.ref = ref
    this.pages = pages
    this.chapterNumber = parseChapterNumber(item.subtitle)
    const saved = this.deps.progress?.read(this.deps.source.id, ref)
    // The coordinator always passes a start (0 when the item has no stored
    // position), so only a real page beats the chapter's saved progress.
    const startAt = options.startAt || saved || 0
    this.position = clampPage(startAt, this.pages.length)
    this.status = 'ready'
    this.preloader.sync(this.pages, this.position)
    this.events.emit({ type: 'ready' })
  }

  async play(): Promise<void> {
    if (this.status !== 'idle' && this.status !== 'loading') {
      this.status = 'playing'
    }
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
    const next = await resolveLanguageSwitch(
      this.deps.source,
      this.ref,
      language
    )
    if (!next) return null
    this.ref = next.ref
    this.pages = next.pages
    this.moveTo(clampPage(this.position, this.pages.length))
    return next.ref
  }

  getSnapshot(): EngineSnapshot {
    return {
      position: this.position,
      duration: this.pages.length,
      buffered: bufferedPages(this.position, this.pages.length),
      status: this.status,
    }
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
    const spreads =
      this.reading.state.mode === 'double' ? buildSpreads(this.pages) : null
    return stepPosition(this.position, delta, this.pages.length, spreads)
  }

  private moveTo(page: number): void {
    if (this.status === 'ended') this.status = 'paused'
    this.position = page
    if (this.ref) {
      this.deps.progress?.save(this.deps.source.id, this.ref, page, {
        pageCount: this.pages.length,
        chapterNumber: this.chapterNumber,
      })
    }
    this.preloader.sync(this.pages, page)
    this.events.emit({ type: 'timeupdate' })
  }
}
