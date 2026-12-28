/**
 * The "Openings and endings" path of a song page.
 *
 * @module domains/music/mappers/song-page-blocks/theme-path
 */
import { buildCatalogHref } from '@utils/entity-route'
import { orderThemes, themeCode } from './helpers'
import { buildThemeRows } from './song-rows'
import type { SongPageBlocksInput, SongThemePath } from './types'

/** MAL ranges may carry their own `eps` word; the card writes it once. */
const EPISODES_PREFIX = /^eps?\b\.?\s*/i

const plural = (count: number, word: string): string =>
  `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * @param musicId - The song of the page
 * @param input - The page input: the anime, its themes and their covers
 * @returns The themes openings first with the current one marked, or
 * `undefined` without an anime, with fewer than two themes or when the song
 * is not among them
 */
export const buildThemePath = (
  musicId: number,
  { anime, themes, coverFor }: SongPageBlocksInput
): SongThemePath | undefined => {
  const ordered = orderThemes(themes)
  const current = ordered.findIndex(({ id }) => id === musicId)
  if (!anime || ordered.length < 2 || current < 0) return undefined
  const count = (type: string) =>
    ordered.filter((theme) => theme.type === type).length
  const entries = ordered.map((theme, index) => {
    const range = theme.episodes?.trim().replace(EPISODES_PREFIX, '')
    return {
      position: index + 1,
      href: buildCatalogHref('music', theme.id, theme.title),
      title: theme.title?.trim() || 'Untitled',
      imageUrl: coverFor(theme.id),
      meta: range ? `${themeCode(theme)} · Eps ${range}` : themeCode(theme),
      isCurrent: index === current,
    }
  })
  return {
    anime: {
      title: anime.title,
      href: anime.href,
      imageUrl: anime.imageUrl ?? '',
      summary: [
        plural(count('OP'), 'opening'),
        plural(count('ED'), 'ending'),
      ].join(' · '),
    },
    note: `You're on ${current + 1} of ${ordered.length}, openings first`,
    entries,
    rows: buildThemeRows(ordered, entries),
  }
}
