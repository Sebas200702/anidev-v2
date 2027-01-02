/**
 * Paged manga engine implementing the F0 {@link MediaEngine} contract.
 *
 * @module domains/player/engines/manga/service
 * @remarks
 * Position is the page index, duration the page count. The chapter ends only
 * past the last page. Page URLs live here only, never in the queue item.
 */
import { initImageRetry } from '@manga/components/manga-reader/image-retry'
import type { ChapterRef } from '@player/manga-sources'
import type {
  EngineEvent,
  EngineSnapshot,
  MangaItem,
  MediaEngine,
} from '@player/types'
import { MangaChapterLoader } from './chapter-loader'
import { MANGA_CAPABILITIES } from './constants'
import { resolveLanguageSwitch } from './language'
import { clampPage } from './navigation'
import {
  saveChapterProgress,
  snapshotOf,
  stepWithReading,
} from './open-chapter'
import { withPageSize } from './reading'

/** Reader engine over an abstract {@link MangaSource}. */
export class MangaEngine
  extends MangaChapterLoader
  implements MediaEngine<MangaItem>
{
  readonly kind = 'manga'
  readonly capabilities = MANGA_CAPABILITIES
  private lastSwitch = 0
  private pendingSwitches = 0

  async play(): Promise<void> {
    if (this.status !== 'idle' && this.status !== 'loading')
      this.status = 'playing'
  }

  pause(): void {
    if (this.status === 'playing') this.status = 'paused'
  }

  seek(page: number): void {
    if (this.status === 'loading') return
    this.moveTo(clampPage(Math.round(page), this.pages.length))
  }

  /** Steps forward a page (a spread in double mode); past the last page ends. */
  next(): void {
    if (this.status === 'loading') return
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
    if (this.status === 'loading') return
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

  /** Whether a language pick is still waiting for its chapter. */
  hasPendingSwitch(): boolean {
    return this.pendingSwitches > 0
  }

  /**
   * Same chapter number in `language`, keeping the page; `null` if none.
   *
   * @remarks
   * Only the latest pick wins: an earlier one that resolves later is dropped
   * before it shows anything or saves progress for a chapter never read.
   */
  async switchLanguage(language: string): Promise<ChapterRef | null> {
    if (!this.ref) return null
    const id = this.loadId
    this.lastSwitch += 1
    const pick = this.lastSwitch
    this.pendingSwitches += 1
    const found = resolveLanguageSwitch(this.deps.source, this.ref, language)
    const next = await found.finally(() => {
      this.pendingSwitches -= 1
    })
    // Another chapter opened or another pick came meanwhile: stale answer.
    if (!next || id !== this.loadId || pick !== this.lastSwitch) return null
    this.fellBackFrom = null
    this.ref = next.ref
    this.pages = next.pages
    const info = this.deps.source.getChapterProviderInfo?.(next.ref)
    this.provider = info?.provider ?? null
    this.providers = info?.providers ?? []
    this.moveTo(clampPage(this.position, next.pages.length))
    return next.ref
  }

  /**
   * Reloads the current chapter from `provider`, keeping the page.
   * Returns `false` when the server failed or another switch superseded it.
   */
  async switchProvider(provider: string): Promise<boolean> {
    if (!this.ref) return false
    const { source } = this.deps
    const id = this.loadId
    this.lastSwitch += 1
    const pick = this.lastSwitch
    this.pendingSwitches += 1
    const pages = await source
      .getPages(this.ref, undefined, provider)
      .finally(() => {
        this.pendingSwitches -= 1
      })
    if (pages.length === 0 || id !== this.loadId || pick !== this.lastSwitch) {
      return false
    }
    this.pages = pages
    const info = source.getChapterProviderInfo?.(this.ref)
    this.provider = info?.provider ?? provider
    if (info && info.providers.length > 0) {
      this.providers = info.providers
    }
    this.moveTo(clampPage(this.position, this.pages.length))
    return true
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
    this.endLifecycle()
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
    const { deps, ref, chapterNumber, pages } = this
    const coverUrl = this.item?.artworkUrl
    const meta = { pageCount: pages.length, chapterNumber, coverUrl }
    saveChapterProgress(deps, ref, page, meta)
    this.preloader.sync(this.pages, page)
    this.events.emit({ type: 'timeupdate' })
  }
}
