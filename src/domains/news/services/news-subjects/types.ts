/**
 * @module domains/news/services/news-subjects/types
 */
import type { NewsEntityType } from '@news/types'

/** The catalog entry an article talks about, as the pages draw it. */
export interface NewsSubject {
  type: NewsEntityType
  id: number
  /** Romaji for works, like every title of the site. */
  name: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  href: string
  coverUrl: string
  /** Landscape artwork behind a card; `null` when the entry has none. */
  artUrl: string | null
}

/** What the article's catalog card adds to a {@link NewsSubject}. */
export interface NewsSubjectCard extends NewsSubject {
  /** `TV · 2027` */
  meta: string | null
  /** Studio or magazine. */
  company: string | null
}

export interface NewsArtwork {
  hero: string | null
  inline: string[]
}
