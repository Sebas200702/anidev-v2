/**
 * Props contract of the manga page composer.
 *
 * @module domains/manga/components/manga-page/types
 */
import type { EntityTab } from '@components/entity-page'
import type { MangaChaptersState } from '@manga/services/manga-chapters'
import type { MangaPage } from '@manga/services/manga-page'
import type { ChapterOrder } from '@manga/utils/manga-chapter-volumes'
import type { MangaPageTab } from '@manga/utils/manga-page'

/** Everything the manga page renders. Named slot: `actions` (hero buttons). */
export interface MangaPageProps {
  /** Full payload, cast, staff and relations. */
  page: MangaPage
  /** Active tab. */
  tab: MangaPageTab
  /** Tab bar links of the tabs that have data. */
  tabs: EntityTab[]
  /** Stored chapters of the work (silently refreshed in the background). */
  chapters: MangaChaptersState
  /** Language the chapter list shows. */
  language?: string
  /** Reading direction of the chapter list (`?order=`). */
  chapterOrder?: ChapterOrder
  /** 1-based page of the chapter list (`?chapters=N`). */
  chapterPage?: number
  /** Pathname the chapter pager links to (the chapters tab). */
  chapterBasePath?: string
}
