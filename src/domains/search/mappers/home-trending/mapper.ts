/**
 * Maps the home trending picks to dossier entries, one file per kind of
 * catalog (media, people, companies).
 *
 * @module domains/search/mappers/home-trending/mapper
 */
export { mapMagazineEntry, mapStudioEntry } from './mapper-companies'
export { mapAnimeEntry, mapMangaEntry, mapMusicEntry } from './mapper-media'
export {
  mapArtistEntry,
  mapCharacterEntry,
  mapStaffEntry,
} from './mapper-people'
