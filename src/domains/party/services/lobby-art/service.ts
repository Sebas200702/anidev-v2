/**
 * Artwork of "Start with something" in the lobby: the most popular title of
 * each catalog a room can play.
 *
 * @module domains/party/services/lobby-art/service
 * @remarks
 * Best effort, a failing catalog is left out. The search shares its cache and
 * its safety floor.
 */
import { SEARCH_UNFILTERED_FACETS } from '@search/constants'
import { mapCatalogRequest } from '@search/mappers/catalog-request'
import { catalogSearchService } from '@search/services/catalog-search'
import { logger } from '@utils/logger-util'
import { toSizedMediaUrl } from '@utils/media-variant'
import type { LobbyArt, LobbyArtKind, LobbyArtPick } from './types'

interface ArtCard {
  title: string
  artists?: readonly { name: string }[]
  imageUrl?: string | null
  coverUrl?: string | null
}

const loadPick = async (
  type: LobbyArtKind
): Promise<LobbyArtPick | undefined> => {
  try {
    const state = { ...SEARCH_UNFILTERED_FACETS, type, sort: 'popularity' }
    const { value } = await catalogSearchService.searchRequest(
      mapCatalogRequest(state, {}, 1)
    )
    const card = value.list[0] as ArtCard | undefined
    const image = card?.imageUrl || card?.coverUrl
    if (!card || !image) return undefined
    const artist = card.artists?.[0]?.name
    return {
      label: [card.title, artist].filter(Boolean).join(' · '),
      imageUrl: toSizedMediaUrl(image, 640),
    }
  } catch (error) {
    logger.warn({ err: error, type }, '[PARTY] lobby art unavailable')
    return undefined
  }
}

/** One pick per catalog; a missing one has no key. */
export const loadLobbyArt = async (): Promise<LobbyArt> => {
  const kinds: LobbyArtKind[] = ['anime', 'music', 'manga']
  const picks = await Promise.all(kinds.map(loadPick))
  return Object.fromEntries(
    kinds.flatMap((kind, index) => (picks[index] ? [[kind, picks[index]]] : []))
  )
}
