/**
 * What the chapter list draws for a state, language, page and order.
 *
 * @module domains/manga/components/manga-chapter-list/list-view
 */
import type { MangaChaptersState } from '@manga/services/manga-chapters'
import { buildChapterPageHrefs } from '@manga/utils/manga-chapter-paging'
import {
  type ChapterOrder,
  groupChaptersByVolume,
  paginateVolumeGroups,
} from '@manga/utils/manga-chapter-volumes'
import { getLanguageLabel } from '@streaming/languages'
import type { ListedChapter } from './types'

interface ChapterListInput {
  state: MangaChaptersState
  language?: string
  page?: number
  order: ChapterOrder
  basePath: string
  title?: string
  artworkUrl?: string
  mangaType?: string
  /** Chapters per page. */
  size?: number
}

/** Active language, paged volumes, pager links and reader queue data. */
export const buildChapterListView = ({
  state,
  language,
  page,
  order,
  basePath,
  title,
  artworkUrl,
  mangaType,
  size,
}: ChapterListInput) => {
  const active =
    state.activeLanguage ?? language ?? state.chapters[0]?.language ?? ''
  const missingLabel = state.requestedLanguage
    ? getLanguageLabel(state.requestedLanguage)
    : undefined
  const chapters: readonly ListedChapter[] =
    state.chapters.length > 0 ? state.chapters : (state.catalog ?? [])
  const paged = paginateVolumeGroups(groupChaptersByVolume(chapters), {
    page,
    order,
    size,
  })
  const hrefs = buildChapterPageHrefs(
    basePath,
    paged.pageCount,
    language,
    order
  )
  const chapterIndex = chapters.map(({ id, number, pageCount }) => [
    id,
    number,
    pageCount ?? 0,
  ])
  const queue = {
    title: title ?? 'Manga',
    language: active,
    artworkUrl,
    mangaType,
  }
  return { active, missingLabel, chapters, paged, hrefs, chapterIndex, queue }
}
