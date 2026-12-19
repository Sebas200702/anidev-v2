/**
 * Row mappers for characters, artists and staff.
 *
 * @module domains/search/utils/search-rows/people
 */
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { formatPersonName } from '@utils/person-name'
import { isRaw, joinMeta, positive, text } from './guards'
import { UNKNOWN_CHARACTER_ROLE } from './constants'
import type { Raw } from './guards'
import type { QuickSearchRow } from './types'
import {
  buildArtistSlug,
  buildArtistTabHref,
} from '@music/utils/artist-page-tab'

const count = (value: unknown, unit: string) => {
  const amount = positive(value)
  return amount === undefined
    ? undefined
    : `${amount.toLocaleString('en-US')} ${unit}`
}

const upper = (value: unknown) =>
  text(value).replaceAll('_', ' ').replaceAll('-', ' ').toUpperCase() ||
  undefined

/** `CV Mayumi Tanaka · Colleen Schemmel (EN)`. */
const voiceCast = (value: unknown) => {
  const actors = Array.isArray(value) ? value.filter(isRaw) : []
  const names = actors.flatMap(({ name, language }) => {
    const display = formatPersonName(text(name))
    if (!display) return []
    return text(language) === 'Japanese' ? display : `${display} (EN)`
  })
  return names.length ? `CV ${names.join(' · ')}` : undefined
}

const getOthersSuffix = (others: number) => (others > 0 ? ` +${others}` : '')

const getStaffTag = (kind: unknown, isVoiceActor: boolean) => {
  if (!kind) return undefined
  return isVoiceActor ? 'VOICE ACTOR' : 'STAFF'
}

/**
 * Character row: voice cast (or kanji), cast role and best-known anime.
 *
 * @returns `null` when the card has no name or MAL id
 */
export const toCharacterRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.malId !== 'number') return null
  const kanji = text(raw.nameKanji)
  const anime = isRaw(raw.anime) ? text(raw.anime.title) : ''
  const others = (positive(raw.animeCount) ?? 1) - 1
  return {
    id: `characters-${raw.malId}`,
    type: 'characters',
    title: formatPersonName(name),
    subtitle:
      voiceCast(raw.voiceActors) ??
      (kanji && kanji !== name ? kanji : undefined),
    tag: upper(raw.role) || upper(UNKNOWN_CHARACTER_ROLE),
    meta: anime ? `${anime}${getOthersSuffix(others)}` : '',
    imageUrl: text(raw.imageUrl) || undefined,
    thumb: 'round',
    href: buildCharacterHref({ malId: raw.malId, name }),
  }
}

/**
 * Artist row: top song and song/anime counts.
 *
 * @returns `null` when the card has no name or id
 */
export const toArtistRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.id !== 'number') return null
  const song = isRaw(raw.topSong) ? raw.topSong : undefined
  return {
    id: `artists-${raw.id}`,
    type: 'artists',
    title: name,
    subtitle: song
      ? [text(song.title), text(song.animeTitle)].filter(Boolean).join(' — ')
      : undefined,
    meta: joinMeta([count(raw.songs, 'SONGS'), count(raw.anime, 'ANIME')]),
    imageUrl: text(raw.imageUrl) || undefined,
    thumb: 'round',
    href: buildArtistTabHref({
      id: raw.id,
      slug: buildArtistSlug(name),
      tab: 'overview',
    }),
  }
}

/**
 * Staff row: kind tag, role or credit count, birthday and favorites.
 *
 * @returns `null` when the card has no name or MAL id
 */
export const toStaffRow = (raw: Raw): QuickSearchRow | null => {
  const name = text(raw.name)
  if (!name || typeof raw.malId !== 'number') return null
  const display = formatPersonName(name)
  const isVoiceActor = raw.kind === 'voice-actor'
  const birthday = text(raw.birthday)
  return {
    id: `staff-${raw.malId}`,
    type: 'staff',
    title: display,
    subtitle: display === name ? undefined : name,
    tag: getStaffTag(raw.kind, isVoiceActor),
    meta: joinMeta([
      isVoiceActor
        ? count(raw.voiceRoles, 'ROLES')
        : count(raw.credits, 'CREDITS'),
      birthday && `B. ${birthday}`,
      count(raw.favorites, 'FAVORITES'),
    ]),
    imageUrl: text(raw.imageUrl) || undefined,
    thumb: 'round',
    href: buildPersonHref({ malId: raw.malId, name }),
  }
}
