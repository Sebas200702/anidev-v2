/**
 * Shapes of the news closing CTA.
 *
 * @module domains/news/components/news-cta/types
 */
import type { Locale } from '@shared/i18n/locales'

export interface NewsPick {
  /** `Title · Episode 13`. */
  line: string
  href: string
  imageUrl: string
}

export interface NewsPlayPick extends NewsPick {
  audioUrl: string
  title: string
  artist: string
}

export interface NewsPicks {
  watch?: NewsPick
  read?: NewsPick & { spine: string }
  play?: NewsPlayPick
}

export interface NewsCtaProps {
  picks: NewsPicks | Promise<NewsPicks>
}

interface Dated {
  malId: number
  title: string
  date: string
  score: number | null
}

export interface NewsPickSources {
  /** Language of the lines; English without one. */
  locale?: Locale
  /** `YYYY-MM-DD`; later dates have not come out yet. */
  today: string
  episodes: readonly (Dated & { episode: number | null; artUrl: string })[]
  chapters: readonly (Dated & { posterUrl: string })[]
  songs: readonly {
    id: number
    title: string
    coverUrl: string
    audioUrl: string
    isPlayable: boolean
    artists: readonly { name: string }[]
    anime: { title: string } | null
  }[]
}
