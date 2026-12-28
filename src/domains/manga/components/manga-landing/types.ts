/**
 * Props of the manga landing sections.
 *
 * @module domains/manga/components/manga-landing/types
 */
import type {
  LandingMagazine,
  MangaAdaptationPair,
  MangaCard,
  MangaGroup,
  RankedManga,
  ReadableManga,
  TodayChapter,
} from '@manga/types'

export interface MangaLandingHeroProps {
  total: number
  featured: RankedManga | null
  author: string | null
  covers: MangaCard[]
  searchHref: string
}

export interface TodayShelfProps {
  /** Dates around the render, newest first. */
  chapters: TodayChapter[]
  /** Moment of the render, epoch ms. */
  now: number
}

export interface ReadNowProps {
  items: ReadableManga[]
  allHref: string
}

export interface MangaGroupsProps {
  groups: (MangaGroup & { href: string })[]
}

export interface RankedMangaProps {
  items: RankedManga[]
  viewAllHref: string
}

export interface MangaPairsProps {
  pairs: MangaAdaptationPair[]
}

export interface MangaMagazinesProps {
  items: LandingMagazine[]
  allHref: string
}
