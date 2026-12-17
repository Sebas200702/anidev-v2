/**
 * Groups characters and backgrounds by anime for the profile image pickers.
 *
 * @module domains/user/mappers/profile-gallery/mapper
 */
import { ARTWORK_MIN_SIZE } from '@anime/constants'
import { buildArtworkPool } from '@anime/mappers/anime-carousel'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { MediaAsset } from '@media/types'
import {
  GALLERY_BANNERS_PER_ANIME,
  GALLERY_CHARACTERS_PER_ANIME,
  GALLERY_GROUPS,
} from '@user/constants'
import { formatPersonName } from '@utils/person-name'
import type {
  GalleryBanner,
  GalleryCastRow,
  GalleryCharacter,
  GalleryGroup,
  MapProfileGalleryInput,
} from './types'

const LEAD_ROLE = 'Main'

/**
 * Backgrounds of an anime that can be a profile banner, in a stable order:
 * the picker shows them and the API resolves a pick by its position.
 */
export const buildBannerVariants = (
  animeId: number,
  media: MediaAsset[]
): string[] =>
  buildArtworkPool(
    animeId,
    media,
    ['background'],
    ARTWORK_MIN_SIZE.backdrop
  ).slice(0, GALLERY_BANNERS_PER_ANIME)

const mapCharacter = (row: GalleryCastRow): GalleryCharacter => ({
  id: row.characterId,
  name: formatPersonName(row.name),
  role: row.role,
  imageUrl: buildMediaUrl({
    entity: 'character',
    entity_id: row.characterId,
    type: 'poster',
    size: 'large',
  }),
})

/**
 * First row per character: a role change within a show repeats them, and the
 * catalog has a few people twice under the same name.
 */
const uniqueCharacters = (rows: GalleryCastRow[]): GalleryCastRow[] => {
  const seen = new Set<number | string>()
  return rows.filter(({ characterId, name }) => {
    const displayName = formatPersonName(name)
    const isNew = !seen.has(characterId) && !seen.has(displayName)
    seen.add(characterId).add(displayName)
    return isNew
  })
}

/**
 * Builds the gallery, most popular anime first.
 *
 * @remarks
 * An anime whose lead already appeared is a sequel or a retelling of a
 * previous group and is left out, so the list covers more stories.
 *
 * @param input - Anime by popularity, their cast by relevance, and artwork
 * @returns At most {@link GALLERY_GROUPS} groups
 */
export const mapProfileGallery = ({
  animes,
  cast,
  mediaByAnime,
}: MapProfileGalleryInput): GalleryGroup[] => {
  const castByAnime = Map.groupBy(cast, ({ animeId }) => animeId)
  const seenLeads = new Set<number>()
  const groups: GalleryGroup[] = []

  for (const { malId, title, titleEnglish } of animes) {
    const rows = uniqueCharacters(castByAnime.get(malId) ?? [])
    const leads = rows.filter(({ role }) => role === LEAD_ROLE)
    const isRepeated = leads.some((row) => seenLeads.has(row.characterId))
    if (rows.length === 0 || isRepeated) continue
    for (const { characterId } of leads) seenLeads.add(characterId)
    const banners = buildBannerVariants(malId, mediaByAnime[malId] ?? [])
    groups.push({
      animeId: malId,
      title: titleEnglish?.trim() || title,
      characters: rows.slice(0, GALLERY_CHARACTERS_PER_ANIME).map(mapCharacter),
      banners: banners.map((imageUrl, index) => ({
        animeId: malId,
        variant: index + 1,
        imageUrl,
      })),
    })
    if (groups.length === GALLERY_GROUPS) break
  }
  return groups
}

const hashText = (text: string): number =>
  [...text].reduce(
    (hash, char) => (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0,
    0
  )

/**
 * Images a new profile starts with: a character and a banner of one anime.
 *
 * @param seed - User id; the same user always gets the same pair
 */
export const pickDefaultImages = (
  groups: GalleryGroup[],
  seed: string
): { avatar?: GalleryCharacter; banner?: GalleryBanner } => {
  const complete = groups.filter(({ banners }) => banners.length > 0)
  const group = complete[hashText(seed) % complete.length]
  return group ? { avatar: group.characters[0], banner: group.banners[0] } : {}
}
