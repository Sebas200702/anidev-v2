/**
 * The songs that follow a clicked card in its list.
 *
 * @module domains/anime/components/theme-player/list-following
 */
import type { MusicItemInput } from '@player/utils/music-item'
import { PLAY_SELECTOR } from './player-constants'

/** Reads the player input a `data-theme-play` element carries. */
export const readThemeInput = (button: HTMLElement): MusicItemInput => ({
  audioUrl: button.dataset.themePlay ?? '',
  title: button.dataset.themeTitle || button.getAttribute('aria-label') || '',
  artist: button.dataset.themeArtist,
  artworkUrl: button.dataset.themeCover,
  animeId: Number(button.dataset.themeAnime) || undefined,
  animeTitle: button.dataset.themeAnimeTitle,
  themeLabel: button.dataset.themeLabel,
})

/**
 * @returns The inputs of the cards after `button` inside its list (`ol` or
 * `ul`), in page order, one per song; none outside a list
 */
export const getFollowingThemes = (button: HTMLElement): MusicItemInput[] => {
  const list = button.closest('ol, ul')
  if (!list) return []
  const all = [...list.querySelectorAll<HTMLElement>(PLAY_SELECTOR)]
  const index = all.indexOf(button)
  const seen = new Set<string | undefined>([button.dataset.themePlay])
  return all
    .slice(index + 1)
    .filter(
      (entry) =>
        !seen.has(entry.dataset.themePlay) && seen.add(entry.dataset.themePlay)
    )
    .map(readThemeInput)
}
