/**
 * Tab-specific details of a card, from data that is cheap to load.
 *
 * @module domains/seo/services/og-image/loaders/extras
 * @remarks Every branch degrades to `null`: a missing count, an unavailable
 * service or an unknown tab simply leaves the card without the detail.
 */
import type { OgSection } from '@seo/constants/og-image'
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeStaffService } from '@anime/services/anime-staff'
import { mangaPageService } from '@manga/services/manga-page'
import { logger } from '@utils/logger-util'
import type { OgSong } from '../types'
import type { OgSource } from './types'

/** Raw detail: image URLs are still `/media/...` paths. */
export type OgExtraSource =
  | { kind: 'avatars'; urls: string[]; label: string }
  | { kind: 'numeral'; value: string; label: string }
  | { kind: 'disc'; value: string; label: string }
  | { kind: 'songs'; songs: OgSong[]; label: string }

/** Avatars of a cast row (`PersonAvatar`), as many as fit the hero. */
const AVATARS = 6
/** Song rows the hero has room for. */
const SONGS = 2

const urls = (list: ReadonlyArray<string | null | undefined>): string[] =>
  list.filter((url): url is string => Boolean(url)).slice(0, AVATARS)

const numeral = (
  count: number | undefined,
  label: string
): OgExtraSource | null =>
  count ? { kind: 'numeral', value: String(count), label } : null

const safely = async <T>(load: () => Promise<T>): Promise<T | null> => {
  try {
    return await load()
  } catch (err) {
    logger.warn({ err }, 'og image detail unavailable')
    return null
  }
}

const animeExtra = async (
  id: number,
  tab: string,
  { stats, songs }: OgSource
): Promise<OgExtraSource | null> => {
  if (tab === 'episodes') return numeral(stats?.episodes, 'Episodes')
  if (tab === 'music') {
    const { openings = 0, endings = 0 } = stats ?? {}
    if (!(openings + endings)) return null
    const label = `${openings} OP · ${endings} ED`
    return songs?.length
      ? { kind: 'songs', songs: songs.slice(0, SONGS), label }
      : { kind: 'disc', value: String(openings + endings), label }
  }
  if (tab === 'characters') {
    const cast = await safely(() =>
      animeCharacterService.getAnimeCharacters(id, { animeKnown: true })
    )
    return avatarsOf(
      cast?.value.map((c) => c.imageUrl),
      'Characters'
    )
  }
  if (tab === 'staff') {
    const staff = await safely(() =>
      animeStaffService.getAnimeStaff(id, { animeKnown: true })
    )
    return avatarsOf(
      staff?.value.map((s) => s.person.imageUrl),
      'Staff'
    )
  }
  return null
}

const avatarsOf = (
  list: ReadonlyArray<string | null | undefined> | undefined,
  label: string
): OgExtraSource | null => {
  const found = urls(list ?? [])
  return found.length >= 2 ? { kind: 'avatars', urls: found, label } : null
}

const mangaExtra = async (
  id: number,
  tab: string,
  { stats }: OgSource
): Promise<OgExtraSource | null> => {
  if (tab === 'chapters') return numeral(stats?.chapters, 'Chapters')
  if (tab !== 'characters' && tab !== 'staff') return null
  const page = await safely(() => mangaPageService.getMangaPage(id))
  if (!page) return null
  return tab === 'characters'
    ? avatarsOf(
        page.value.characters.map((c) => c.imageUrl),
        'Characters'
      )
    : avatarsOf(
        page.value.staff.map((s) => s.person.imageUrl),
        'Staff'
      )
}

/**
 * Detail drawn under the title (avatars) or beside the art (numeral, disc).
 *
 * @param section - Entity section
 * @param id - Entity id
 * @param tab - Tab id; `undefined` is the overview (no detail)
 * @param source - Data the section loader already produced
 */
export const loadOgExtraSource = async (
  section: OgSection,
  id: number,
  tab: string | undefined,
  source: OgSource
): Promise<OgExtraSource | null> => {
  if (!tab) return null
  const { stats = {} } = source
  switch (section) {
    case 'anime':
      return animeExtra(id, tab, source)
    case 'manga':
      return mangaExtra(id, tab, source)
    case 'character':
      return tab === 'voices'
        ? avatarsOf(source.avatarUrls, 'Voice actors')
        : null
    case 'staff':
      return tab === 'credits'
        ? numeral(stats.credits, 'Credits')
        : numeral(stats.voices, 'Roles')
    case 'studio':
      return numeral(stats.anime, 'Anime')
    case 'magazine':
      return numeral(stats.series, 'Series')
    case 'artist':
      return tab === 'songs' && stats.themes
        ? { kind: 'disc', value: String(stats.themes), label: 'Themes' }
        : numeral(stats.anime, 'Anime')
    default:
      return null
  }
}
