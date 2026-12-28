/**
 * Data of the product landing (`/welcome`).
 *
 * @module domains/search/types/welcome-types
 */
import type { MusicCard } from '@music/types'
import type { NewsStory } from '@news/services/news-pages'

/** A theme of a featured work. */
export interface WelcomeSong {
  title: string
  artist: string
  coverUrl: string
  href: string
}

/** One story as anime, manga and songs. */
export interface WelcomeWork {
  anime: {
    malId: number
    title: string
    href: string
    year: number | null
    episodes: number | null
    bannerUrl: string
    posterUrl: string
  }
  manga: {
    title: string
    href: string
    volumes: number | null
    year: number | null
    coverUrl: string
  }
  songs: WelcomeSong[]
}

/** A well-known anime, for the walls of covers. */
export interface WelcomePoster {
  title: string
  href: string
  posterUrl: string
}

/** The cached catalog pool the page rotates through. */
export interface WelcomePool {
  works: WelcomeWork[]
  posters: WelcomePoster[]
}

/** An airing slot, in Japan time. */
export interface WelcomeSlot {
  title: string
  href: string
  posterUrl: string
  /** `HH:MM`, or `null` when no hour is known. */
  time: string | null
  /** The airing instant, epoch ms; `null` with `time`. */
  at: number | null
}

/** One day of the running week, by Japan dates. */
export interface WelcomeDay {
  date: string
  /** `Mon`. */
  label: string
  day: number
  isToday: boolean
  slots: WelcomeSlot[]
}

/** Everything one render of the landing draws; a failed part is empty. */
export interface WelcomePage extends WelcomePool {
  songs: MusicCard[]
  week: WelcomeDay[]
  news: NewsStory[]
}

/** What the page route knows about the request. */
export interface WelcomeRequest {
  /** Season on air, lower case. */
  season: string
  year: number
  now: number
}
