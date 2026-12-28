/**
 * Short facts of the works of the landing.
 *
 * @module domains/manga/components/manga-landing/facts
 */
import type { RankedManga, ReadableManga } from '@manga/types'
import { LANGUAGE_CHIPS, MANGA_FORMATS } from './constants'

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

const sizeOf = ({ volumes, chapters, year }: RankedManga) => {
  if (volumes) return `${volumes} volumes`
  return chapters ? `${chapters} chapters` : year
}

/** `Manga · 24 volumes`, else chapters, else the year. */
export const rankFacts = (work: RankedManga): string =>
  [formatOf(work.type), sizeOf(work)].filter(Boolean).join(' · ')

/** `419 chapters · en es pt-BR es-419 +15`. */
export const readFacts = ({ chapters, languages }: ReadableManga): string => {
  const rest = languages.length - LANGUAGE_CHIPS
  const listed = languages.slice(0, LANGUAGE_CHIPS)
  if (rest > 0) listed.push(`+${rest}`)
  const count = `${chapters.toLocaleString('en-US')} ${chapters === 1 ? 'chapter' : 'chapters'}`
  return [count, listed.join(' ')].filter(Boolean).join(' · ')
}
