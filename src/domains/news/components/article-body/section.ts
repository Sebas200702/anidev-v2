/**
 * A `catalog` block with its title, from what was read for the entry.
 *
 * @module domains/news/components/article-body/section
 */
import type {
  ArticleSection,
  ArticleSections,
  SectionName,
} from '@news/services/news-sections'

export interface SectionPiece extends ArticleSection {
  type: 'section'
  title: string
  /** Index of its block in the stored body. */
  from: number
}

const TITLES: Record<SectionName, string> = {
  synopsis: 'Synopsis',
  seasons: 'Seasons',
  staff: 'Staff',
  cast: 'Main cast',
  songs: 'Theme songs',
  works: 'Known works',
}

/** @returns Nothing without data: an empty list never shows. */
export const sectionPiece = (
  name: SectionName,
  data: ArticleSections,
  from: number
): SectionPiece[] => {
  const found = data[name]
  return found ? [{ ...found, type: 'section', title: TITLES[name], from }] : []
}
