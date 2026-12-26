/**
 * Short facts of a ranked work.
 *
 * @module domains/manga/components/manga-landing/facts
 */
import type { RankedManga } from '@manga/types'
import { MANGA_FORMATS } from './constants'

const formatOf = (type: string): string => MANGA_FORMATS[type]?.label ?? type

/** `MANGA · 2004 · 96 CH · 24 VOL`, skipping what is unknown. */
export const shelfFacts = (work: RankedManga): string =>
  [
    formatOf(work.type),
    work.year,
    work.chapters ? `${work.chapters} CH` : null,
    work.volumes ? `${work.volumes} VOL` : null,
  ]
    .filter(Boolean)
    .join(' · ')

/** `Manga · 24 volumes`, else chapters, else the year. */
export const rankFacts = (work: RankedManga): string => {
  const size = work.volumes
    ? `${work.volumes} volumes`
    : work.chapters
      ? `${work.chapters} chapters`
      : work.year
  return [formatOf(work.type), size].filter(Boolean).join(' · ')
}
