/** Paged manga engine implementing the F0 {@link MediaEngine} contract. */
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
import { clampPage } from './navigation'
import {
  resolveLanguageWithProviders,
  resolveProviderSwitch,
} from './provider-switch'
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
  next(): void {
    if (this.status === 'loading') return
    const target = this.step(1)
    if (target !== null) this.moveTo(target)
    else if (this.pages.length > 0) {
      this.status = 'ended'
      this.events.emit({ type: 'ended' })
    }
  }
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
  reportPageSize(index: number, width: number, height: number): void {
    withPageSize(this.pages, index, width, height)
  }
  hasPendingSwitch(): boolean {
    return this.pendingSwitches > 0
  }
  async switchLanguage(language: string): Promise<ChapterRef | null> {
    const next = await this.runSwitch((ref) =>
      resolveLanguageWithProviders(this.deps.source, ref, language)
    )
    if (!next) return null
    this.fellBackFrom = null
    this.ref = next.ref
    this.applySwitch(next.pages, next.info?.provider ?? null, next.info, true)
    return next.ref
  }
  async switchProvider(provider: string): Promise<boolean> {
    const next = await this.runSwitch((ref) =>
      resolveProviderSwitch(this.deps.source, ref, provider)
    )
    if (!next) return false
    this.applySwitch(next.pages, next.info?.provider ?? provider, next.info)
    return true
  }
  private applySwitch(
    pages: MangaEngine['pages'],
    provider: string | null,
    info: { providers: readonly string[] } | undefined,
    replaceProviders = false
  ): void {
    this.pages = pages
    this.provider = provider
    if (replaceProviders || info?.providers.length) {
      this.providers = info?.providers ?? []
    }
    this.moveTo(clampPage(this.position, pages.length))
  }
  private async runSwitch<T>(
    work: (ref: ChapterRef) => Promise<T | null>
  ): Promise<T | null> {
    const ref = this.ref
    if (!ref) return null
    const id = this.loadId
    const pick = (this.lastSwitch += 1)
    this.pendingSwitches += 1
    const next = await work(ref).finally(() => {
      this.pendingSwitches -= 1
    })
    return next && id === this.loadId && pick === this.lastSwitch ? next : null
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
    const meta = {
      pageCount: pages.length,
      chapterNumber,
      coverUrl: this.item?.artworkUrl,
    }
    saveChapterProgress(deps, ref, page, meta)
    this.preloader.sync(pages, page)
    this.events.emit({ type: 'timeupdate' })
  }
}
