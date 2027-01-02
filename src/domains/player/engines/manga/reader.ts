/**
 * Manga engine plus the accessors the reader UI renders from.
 *
 * @module domains/player/engines/manga/reader
 */
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type { EngineLoadOptions, MangaItem } from '@player/types'
import { applyPreferredLanguage } from './preferred-language'
import { MangaEngine } from './service'
import type { ReadingState } from './types'

/** {@link MangaEngine} that also exposes its pages and lets the UI re-lay out. */
export class MangaReaderEngine extends MangaEngine {
  private unavailableLanguage: string | null = null

  override async load(
    item: MangaItem,
    options: EngineLoadOptions
  ): Promise<void> {
    const id = this.beginLoad()
    this.reading.applyDefaults(item.payload.mangaType)
    const own = this.deps.readingFor?.(item.payload.mangaId)
    if (own) this.reading.override(own)
    const { item: resolved, unavailable } = await applyPreferredLanguage(
      this.deps.source,
      item,
      this.deps.preferredLanguage?.(item.payload.mangaId),
      options.signal
    ).catch(() => ({ item, unavailable: null }))
    if (options.signal.aborted || id !== this.loadId) return
    this.unavailableLanguage = unavailable
    await this.finishLoad(id, resolved, options)
  }

  override async switchLanguage(language: string): Promise<ChapterRef | null> {
    const next = await super.switchLanguage(language)
    if (next) this.unavailableLanguage = null
    return next
  }

  /** Preferred language the opened chapter lacks; `null` when honoured. */
  getUnavailableLanguage(): string | null {
    return this.unavailableLanguage ?? this.fellBackFrom
  }

  /** Pages of the loaded chapter, in reading order. */
  getPages(): readonly MangaPage[] {
    return this.pages
  }

  /** Chapter on screen (changes after a language switch). */
  getRef(): ChapterRef | null {
    return this.ref
  }

  /** Active provider id that served the current chapter. */
  getProvider(): string | null {
    return this.provider
  }

  /** All provider ids available for the current chapter. */
  getProviders(): readonly string[] {
    return this.providers
  }

  /** Changes the layout and tells subscribers to redraw. */
  setReading(change: Partial<ReadingState>): void {
    this.reading.choose(change)
    this.events.emit({ type: 'timeupdate' })
  }
}
