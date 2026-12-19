import { FixtureMangaSource } from '@player/manga-sources'
import type {
  ChapterRef,
  MangaChapterInfo,
  MangaPage,
} from '@player/manga-sources'

/** Fixture source whose next `getPages` call can be held until released. */
export class GatedMangaSource extends FixtureMangaSource {
  private gate: Promise<void> | null = null
  private gateLanguage: string | undefined
  private open: () => void = () => {}
  /** Languages whose `getPages` throws. */
  failing = new Set<string>()
  /** Makes `listChapters` reject (a failing `/chapters`). */
  isChapterListDown = false

  /** Holds the next `getPages` call (of `language`, when given). */
  holdNext(language?: string): void {
    this.gateLanguage = language
    this.gate = new Promise((resolve) => {
      this.open = resolve
    })
  }

  release(): void {
    this.open()
  }

  override async listChapters(
    mangaId: string,
    language: string
  ): Promise<MangaChapterInfo[]> {
    if (this.isChapterListDown) throw new Error('chapters down')
    return super.listChapters(mangaId, language)
  }

  override async getPages(ref: ChapterRef): Promise<MangaPage[]> {
    if (this.failing.has(ref.language)) throw new Error('boom')
    const gate =
      !this.gateLanguage || this.gateLanguage === ref.language
        ? this.gate
        : null
    if (gate) {
      this.gate = null
      await gate
    }
    return super.getPages(ref)
  }
}
