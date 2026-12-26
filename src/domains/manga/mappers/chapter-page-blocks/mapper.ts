/**
 * Chapter page blocks — the item context and the manga card of a chapter.
 *
 * @module domains/manga/mappers/chapter-page-blocks/mapper
 */
import { buildMangaHref } from '@manga/utils/manga-chapter-href'
import { buildChapterNav, buildMangaMeta, chapterTitle } from './helpers'
import type { ChapterPageBlocks, ChapterPageBlocksInput } from './types'

/**
 * Builds the props of the chapter `ItemContext` and the manga
 * `ParentEntityCard`.
 *
 * @remarks Pure. No artwork URL for the chapter itself: the frame starts as a page placeholder
 * and the shell fills it with the reader's second page (the first is usually credits) (pages are signed and
 * resolved by the reader); the manga cover stays on the entity card.
 * Neighbours walk the same-language chapters by number.
 * @example
 * const { context, entity } = mapChapterPageBlocks(input)
 */
export const mapChapterPageBlocks = ({
  malId,
  chapterId,
  number,
  language,
  chapters,
  manga,
  hrefFor,
}: ChapterPageBlocksInput): ChapterPageBlocks => {
  const current = chapters.find(({ id }) => id === chapterId)
  const pages = current?.pageCount
  return {
    context: {
      kind: 'chapter',
      aspect: 'page',
      code: `Ch. ${number}`,
      title: chapterTitle(number, current?.title),
      meta: [
        { icon: 'language' as const, label: language.toUpperCase() },
        { icon: 'book' as const, label: pages ? `${pages} pages` : '' },
      ].filter(({ label }) => label !== ''),
      description: null,
      nav: buildChapterNav(
        chapterId,
        chapters,
        hrefFor,
        manga?.imageUrl ?? undefined
      ),
    },
    entity: manga
      ? {
          kind: 'manga',
          title: manga.title,
          titleEnglish: manga.titleEnglish ?? null,
          titleJapanese: manga.titleJapanese ?? null,
          href: buildMangaHref(malId, manga.slug),
          altTitle:
            manga.titleEnglish && manga.titleEnglish !== manga.title
              ? manga.titleEnglish
              : undefined,
          imageUrl: manga.imageUrl ?? undefined,
          meta: buildMangaMeta(manga),
          genres: [...manga.genres, ...manga.themes].map(({ name }) => name),
          synopsis: manga.synopsis,
        }
      : undefined,
  }
}
