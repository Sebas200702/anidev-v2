/**
 * @module lib/db/schemas
 *
 * Named re-exports of all Drizzle ORM schema definitions for the AniDev
 * PostgreSQL database. Tables cover authentication (Better Auth), anime catalog
 * metadata, related media entities, junction relations, and extended user
 * profiles.
 *
 * @remarks
 * Import from `@db/schemas` when repositories need multiple table symbols.
 * Import individual schema files (e.g. `@db/schemas/anime`) when isolating
 * dependencies or avoiding circular imports.
 *
 * @see {@link module:lib/db/client} for query execution
 * @see {@link module:lib/auth/server} for auth table adapter mapping
 */

export { aiCall } from './ai-call'
export { anime, animeTitleSynonym } from './anime'
export { animeExternalIds } from './anime-external'
export { animeMedia } from './anime-media'
export { animeMediaHash } from './anime-media-hash'
export { imageSearchLearnedHash } from './image-search-learned-hash'
export { sceneFrame } from './scene-frame'
export { sceneCoverage } from './scene-coverage'
export { animeExternalLink, mangaExternalLink } from './external-link'
export {
  artistExternalLink,
  staffExternalLink,
  producerExternalLink,
  magazineExternalLink,
} from './entity-external-link'
export { manga, mangaTitleSynonym } from './manga'
export { mangaExternalIds } from './manga-external'
export { mangaMedia } from './manga-media'
export { mangaChapter, mangaChapterSource } from './manga-chapter'
export { mangaChapterInfo } from './manga-chapter-info'
export { mangaPublicationInfo } from './manga-publication-info'
export { mangaVolumeInfo } from './manga-volume-info'
export type { MangaPublisherEntry } from './manga-publication-info'
export {
  mangaGenre,
  mangaTheme,
  mangaDemographic,
  mangaStaff,
  mangaCharacter,
  mangaProducer,
  mangaRelation,
} from './manga-relations'
export {
  animeStaff,
  animeMusic,
  animeCharacter,
  animeRelatedAnime,
  animeProducer,
} from './anime-entity-relations'
export {
  animeGenre,
  animeTheme,
  animeDemographic,
} from './anime-taxonomy-relations'
export { genre, theme, demographic } from './anime-taxonomy'
export { artist } from './artist'
export { artistExternalIds } from './artist-external'
export { artistMedia } from './artist-media'
export { user, session, account, verification } from './auth-schema'
export { deviceCode } from './device-code'
export { character, characterNickname } from './character'
export { characterExternal } from './character-external'
export { characterMedia } from './character-media'
export { characterVoiceActor } from './character-relations'
export { episode } from './episode'
export { episodeMedia } from './episode-media'
export { music, musicVersion, musicResolution } from './music'
export { musicLyrics, musicLyricCut } from './music-lyrics'
export type {
  LyricCutLine,
  MusicLyricsRow,
  NewMusicLyricsRow,
  MusicLyricCutRow,
  NewMusicLyricCutRow,
} from './music-lyrics'
export { musicMedia } from './music-media'
export { musicPlay } from './music-play'
export { musicArtist } from './music-relations'
export { musicStream } from './music-stream'
export { producer, producerTitle } from './producer'
export { producerMedia } from './producer-media'
export { magazine } from './magazine'
export { magazineMedia } from './magazine-media'
export { newsArticle } from './news-article'
export { newsArticleEvent } from './news-article-event'
export { newsSignal } from './news-signal'
export {
  newsStory,
  newsStoryEntity,
  NEWS_ENTITY_TYPES,
  NEWS_STORY_TYPES,
} from './news-story'
export { partyRoom } from './party-room'
export { partyMember } from './party-member'
export { partyRemoval } from './party-removal'
export { playlist } from './playlist'
export { playlistTrack } from './playlist-track'
export { playlistLike } from './playlist-like'
export { profile } from './profile'
export { searchHistory } from './search-history'
export { searchQueryStats } from './search-query-stats'
export { staff, staffAlternativeName } from './staff'
export { staffMedia } from './staff-media'
export { userAnimeList, watchProgress } from './user-media'
export { userQueue } from './user-queue'
export {
  staffFact,
  artistFact,
  characterFact,
  producerFact,
  magazineFact,
} from './entity-fact'
export {
  staffExternalId,
  characterExternalId,
  producerExternalId,
  magazineExternalId,
} from './entity-external-id'
export { artistMember } from './artist-member'
export { personTmdb } from './person-tmdb'
export { mangaProgress } from './manga-progress'
export { continueDismissal } from './continue-dismissal'
export { mediaRevision } from './media-revision'
