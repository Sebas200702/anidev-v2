/**
 * The queue item a playback page would play.
 *
 * @module domains/party/services/page-item/service
 * @remarks
 * Reads the same records as the page, so a room gets the item without anybody
 * loading that page. `undefined` when there is nothing to play there, an
 * episode that has not aired included: the room refuses it and the person lands
 * on its page.
 */
import { mapEpisodeToMediaItem } from '@anime/mappers/episode-media-item'
import { animeService } from '@anime/services/anime'
import { animeEpisodesService } from '@anime/services/anime-episodes'
import { isReleased } from '@anime/utils/episode-release'
import { mangaChaptersService } from '@manga/services/manga-chapters'
import { mangaFullService } from '@manga/services/manga-full'
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import { MUSIC_COVER_WIDTH } from '@music/constants'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicService } from '@music/services/music'
import { buildSongCoverUrl } from '@music/utils/load-song-page'
import { createSongItem } from '@music/utils/song-item'
import { isSongPlayable } from '@music/utils/song-playable'
import type { PartyMediaItem } from '@party/schemas'
import type { PlayerPage } from '@party/utils/parse-player-page'
import { toPartyItem } from '@party/utils/to-party-item'
import type { MediaItem } from '@player/types'
import { createMangaItem } from '@player/utils/manga-item'
import { InfraError } from '@shared/errors/app-error'

type PageOf<K extends PlayerPage['kind']> = Extract<PlayerPage, { kind: K }>

const loadEpisode = async ({ malId, number }: PageOf<'episode'>) => {
  const [{ value: episode }, { value: anime }] = await Promise.all([
    animeEpisodesService.getEpisodeForPage(malId, number),
    animeService.getAnimeDetails(malId),
  ])
  if (!isReleased(episode.release ?? null, Date.now())) return undefined
  return mapEpisodeToMediaItem({
    malId,
    animeTitle: anime.title,
    posterUrl: anime.imageUrl,
    episode,
  })
}

const loadSong = async ({ musicId }: PageOf<'music'>) => {
  const [{ value: details }, [anime]] = await Promise.all([
    musicService.getMusicDetailsById(musicId),
    animeMusicRepository.findFirstAnimeByMusicIds([musicId]).catch(() => []),
  ])
  if (!isSongPlayable(details)) return undefined
  const coverUrl = buildSongCoverUrl(musicId, MUSIC_COVER_WIDTH)
  return createSongItem({ musicId, details, anime, coverUrl })
}

const loadChapter = async ({ malId, chapterId }: PageOf<'manga'>) => {
  const id = parseChapterId(chapterId)
  if (!id) return undefined
  const [chapter, full] = await Promise.all([
    id.kind === 'stored'
      ? mangaChaptersService.getChapterSources(malId, id.id)
      : { number: id.number, language: '' },
    mangaFullService.getMangaFullByMalId(malId).catch(() => null),
  ])
  if (!chapter || (id.kind === 'numbered' && !full)) return undefined
  const number = Number(chapter.number)
  const [volume] = await mangaChaptersService
    .resolveVolumes([{ malId, number }])
    .catch(() => [undefined])
  return createMangaItem({
    malId,
    chapterId,
    chapterNumber: number,
    volume,
    language: chapter.language,
    title: full?.value.title ?? 'Manga',
    artworkUrl: full?.value.imageUrl ?? undefined,
    mangaType: full?.value.type ?? undefined,
  })
}

const load = (page: PlayerPage): Promise<MediaItem | undefined> => {
  if (page.kind === 'episode') return loadEpisode(page)
  return page.kind === 'music' ? loadSong(page) : loadChapter(page)
}

/** @throws InfraError when a dependency is down; a missing record is `undefined` */
export const loadPageItem = async (
  page: PlayerPage
): Promise<PartyMediaItem | undefined> => {
  try {
    const item = await load(page)
    return item && toPartyItem(item)
  } catch (error) {
    if (error instanceof InfraError) throw error
    return undefined
  }
}
