/**
 * The "Openings and endings" path of a song page.
 *
 * @module domains/music/mappers/song-page-blocks/theme-path
 */
import { buildCatalogHref } from '@utils/entity-route'
import { orderThemes, themeCode } from './helpers'
import { buildThemeRows } from './song-rows'
import type { SongPageBlocksInput, SongThemePath } from './types'
import { translator } from '@shared/i18n/translate'

/** MAL ranges may carry their own `eps` word; the card writes it once. */
const EPISODES_PREFIX = /^eps?\b\.?\s*/i

/**
 * @param musicId - The song of the page
 * @param input - The page input: the anime, its themes and their covers
 * @returns The themes openings first with the current one marked, or
 * `undefined` without an anime, with fewer than two themes or when the song
 * is not among them
 */
export const buildThemePath = (
  musicId: number,
  { anime, themes, coverFor, locale }: SongPageBlocksInput
): SongThemePath | undefined => {
  const ordered = orderThemes(themes)
  const current = ordered.findIndex(({ id }) => id === musicId)
  if (!anime || ordered.length < 2 || current < 0) return undefined
  const t = translator(locale)
  const count = (type: string) =>
    ordered.filter((theme) => theme.type === type).length
  const entries = ordered.map((theme, index) => {
    const range = theme.episodes?.trim().replace(EPISODES_PREFIX, '')
    return {
      position: index + 1,
      href: buildCatalogHref('music', theme.id, theme.title),
      title: theme.title?.trim() || t('Untitled'),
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
        count('OP') === 1
          ? t('1 opening')
          : t('{count} openings', { count: count('OP') }),
        count('ED') === 1
          ? t('1 ending')
          : t('{count} endings', { count: count('ED') }),
      ].join(' · '),
    },
    note: t("You're on {position} of {total}, openings first", {
      position: current + 1,
      total: ordered.length,
    }),
    entries,
    rows: buildThemeRows(ordered, entries, locale),
  }
}
