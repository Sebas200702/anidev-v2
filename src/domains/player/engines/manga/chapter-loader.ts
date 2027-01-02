/**
 * Chapter loading lifecycle of the manga engine.
 *
 * @module domains/player/engines/manga/chapter-loader
 * @remarks
 * The engine is reused across chapters, so opening one first leaves the
 * previous: its held progress is sent and its pages are forgotten. A newer
 * load (or destroy) drops the answer of an older one.
 */
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type {
  CastTarget,
  EngineLoadOptions,
  EngineStatus,
  MangaItem,
} from '@player/types'
import { buildPageTarget } from './cast-target'
import { openChapter } from './open-chapter'
import { EngineEmitter } from './emitter'
import { PagePreloader } from './preload'
import { ReadingSettings } from './reading'
import type { MangaEngineDeps } from './types'

/** State of the chapter on screen plus how another one gets loaded. */
export abstract class MangaChapterLoader {
  protected readonly events = new EngineEmitter()
  protected readonly preloader: PagePreloader
  protected ref: ChapterRef | null = null
  /** Chapter on screen, for the cast target's title. */
  protected item: MangaItem | null = null
  protected pages: MangaPage[] = []
  protected provider: string | null = null
  protected providers: readonly string[] = []
  protected position = 0
  protected chapterNumber: number | null = null
  protected status: EngineStatus = 'idle'
  /** Language whose pages were missing, so another one was opened. */
  protected fellBackFrom: string | null = null
  /** Bumped by every load and by destroy, so stale async results are dropped. */
  protected loadId = 0
  readonly reading: ReadingSettings
  private readonly onPageHide = () => this.deps.progress?.flush()

  constructor(protected readonly deps: MangaEngineDeps) {
    this.reading = new ReadingSettings(deps.mangaType)
    this.preloader = new PagePreloader(deps.preloadImage)
    // Page exit: send the last position that the throttle held back.
    globalThis.addEventListener?.('pagehide', this.onPageHide)
  }

  /**
   * Leaves the previous chapter, so nothing of it stays on screen or reacts
   * to input while the next one loads. Returns the id of this load.
   */
  protected beginLoad(): number {
    this.deps.progress?.flush()
    this.preloader.clear()
    this.ref = null
    this.item = null
    this.pages = []
    this.provider = null
    this.providers = []
    this.position = 0
    this.chapterNumber = null
    this.fellBackFrom = null
    this.status = 'loading'
    this.loadId += 1
    this.events.emit({ type: 'statuschange' })
    return this.loadId
  }

  async load(item: MangaItem, options: EngineLoadOptions): Promise<void> {
    await this.finishLoad(this.beginLoad(), item, options)
  }

  /** Opens `item` for the load `id`; a newer load or destroy drops it. */
  protected async finishLoad(
    id: number,
    item: MangaItem,
    options: EngineLoadOptions
  ): Promise<void> {
    const opened = await openChapter(this.deps, item, options)
    if (!opened || id !== this.loadId) return
    this.ref = opened.ref
    this.item = item
    this.pages = opened.pages
    const info = this.deps.source.getChapterProviderInfo?.(opened.ref)
    this.provider = info?.provider ?? null
    this.providers = info?.providers ?? []
    this.chapterNumber = opened.chapterNumber
    this.position = opened.position
    this.fellBackFrom = opened.fellBackFrom
    this.status = 'ready'
    this.preloader.sync(this.pages, this.position)
    this.events.emit({ type: 'ready' })
  }

  /** The page on screen as a cast target; `undefined` with no chapter. */
  castTarget(): CastTarget | undefined {
    const page = this.pages[this.position]
    if (!this.item || !page) return undefined
    return buildPageTarget(this.item, page, this.position, this.pages.length)
  }

  /** Sends held progress, stops listening to the page and drops pending loads. */
  protected endLifecycle(): void {
    this.deps.progress?.flush()
    globalThis.removeEventListener?.('pagehide', this.onPageHide)
    this.loadId += 1
    this.item = null
    this.preloader.clear()
  }
}
