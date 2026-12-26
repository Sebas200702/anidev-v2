/**
 * Kicker copy for a carousel slide, derived from the draw's theme.
 *
 * @module domains/anime/components/anime-carousel/carousel-item/theme-kicker
 * @remarks
 * The carousel shows a random sample of popular anime of one genre, sometimes
 * from one era, so the kicker says exactly that (`Popular Romance · 2013–2019`)
 * instead of a fake trending position.
 *
 * @see {@link CarouselTheme}
 */
import type { CarouselTheme } from '@anime/types'
import { HOME_SHELF_KANJI } from '@utils/home-shelf'

/** Kicker parts: the lead label and an optional highlighted detail. */
export interface ThemeKicker {
  label: string
  detail?: string
}

/**
 * Turns a theme into kicker copy.
 *
 * @returns `Popular {genre}` plus the year window (`2020–Now` when open), or
 * `Popular now` for the plain popularity fallback
 */
export const formatThemeKicker = ({
  genre,
  years,
}: CarouselTheme): ThemeKicker => {
  if (!genre && !years) return { label: 'Popular now' }

  const label = genre ? `Popular ${genre}` : 'Popular'
  if (!years) return { label }

  return { label, detail: `${years.from}–${years.to ?? 'Now'}` }
}

/** Japanese word beside the kicker: the genre drawn, or "popular". */
export const getThemeKanji = ({ genre }: CarouselTheme): string =>
  (genre && HOME_SHELF_KANJI[genre]) || '人気'
