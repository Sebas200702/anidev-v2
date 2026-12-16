/**
 * Entity loaders of the Open Graph cards.
 *
 * @module domains/seo/services/og-image/loaders
 */
import type { OgSection } from '@seo/constants/og-image'
import { loadAnimeSource, loadMangaSource } from './catalog'
import { loadMagazineSource, loadStudioSource } from './producer'
import { loadArtistSource, loadMusicSource } from './music'
import { loadCharacterSource, loadStaffSource } from './people'
import type { OgSource } from './types'

export { OgNotFoundError } from './helpers'
export { loadOgExtraSource } from './extras'
export type { OgExtraSource } from './extras'
export type { OgSource } from './types'

const LOADERS: Record<
  OgSection,
  (id: number, tab?: string) => Promise<OgSource>
> = {
  anime: loadAnimeSource,
  manga: loadMangaSource,
  character: loadCharacterSource,
  staff: loadStaffSource,
  studio: loadStudioSource,
  magazine: loadMagazineSource,
  artist: loadArtistSource,
  music: loadMusicSource,
}

/**
 * Loads the data behind a card through the domain services.
 *
 * @param tab - Tab id; lets a loader skip data only another tab draws
 *
 * @throws {OgNotFoundError} The entity does not exist
 * @throws {InfraError} The catalog is unavailable
 */
export const loadOgSource = (
  section: OgSection,
  id: number,
  tab?: string
): Promise<OgSource> => LOADERS[section](id, tab)
