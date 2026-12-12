/**
 * Manga engine plus the accessors the reader UI renders from.
 *
 * @module domains/player/engines/manga/reader
 */
import type { ChapterRef, MangaPage } from '@player/manga-sources'
import type { EngineLoadOptions, MangaItem } from '@player/types'
import { MangaEngine } from './service'
import type { ReadingState } from './types'

/** {@link MangaEngine} that also exposes its pages and lets the UI re-lay out. */
export class MangaReaderEngine extends MangaEngine {
  override async load(
    item: MangaItem,
    options: EngineLoadOptions
  ): Promise<void> {
    this.reading.applyDefaults(item.payload.mangaType)
    await super.load(item, options)
  }

  /** Pages of the loaded chapter, in reading order. */
  getPages(): readonly MangaPage[] {
    return this.pages
  }

  /** Chapter on screen (changes after a language switch). */
  getRef(): ChapterRef | null {
    return this.ref
  }

  /** Changes the layout and tells subscribers to redraw. */
  setReading(change: Partial<ReadingState>): void {
    if (change.mode) this.reading.setMode(change.mode)
    if (change.direction) this.reading.setDirection(change.direction)
    this.events.emit({ type: 'timeupdate' })
  }
}
