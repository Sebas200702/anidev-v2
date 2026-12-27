/**
 * The cover of a song, from a store or from its anime.
 *
 * @module domains/media/services/resolve-media-assets/music-cover
 */
import { animeMediaRepository } from '@media/repositories/anime-media'
import { MUSIC_COVER_MEDIA_TYPE } from '@media/constants'
import { animeMusicRepository } from '@music/repositories/anime-music'
import { musicCoverService } from '@music/services/music-cover'
import { MediaType, type MediaAsset } from '@media/types/media-types'

/** Poster sizes, best first, for a song cover borrowed from its anime. */
const POSTER_SIZE_RANK: Record<string, number> = { large: 0, default: 1 }

/**
 * Posters of the song's anime as `cover` assets, largest first.
 *
 * @remarks The fallback when no store has art for the song, so fewer songs
 * fall to the placeholder. A failed lookup means no fallback, not an error.
 */
const resolveAnimePosterCover = async (
  musicId: number
): Promise<MediaAsset[]> => {
  try {
    const [first] = await animeMusicRepository.findFirstAnimeByMusicIds([
      musicId,
    ])
    if (!first) return []
    const posters = await animeMediaRepository.getMediaByEntityAndType({
      mediaType: MediaType.POSTER,
      animeId: first.malId,
    })
    const rank = ({ size }: MediaAsset) => POSTER_SIZE_RANK[size ?? ''] ?? 2
    return [...posters]
      .toSorted((a, b) => rank(a) - rank(b))
      .map((poster) => ({
        ...poster,
        mediaType: MUSIC_COVER_MEDIA_TYPE,
        size: 'default',
      }))
  } catch {
    return []
  }
}

/**
 * The song's `cover`: store art from the cover service, else its anime's
 * poster; none when neither exists.
 *
 * @param isCachedOnly - Answer from what is remembered, asking no store;
 * `undefined` when the song was never looked up
 */
export function resolveMusicCover(musicId: number): Promise<MediaAsset[]>
export function resolveMusicCover(
  musicId: number,
  options: { isCachedOnly: boolean }
): Promise<MediaAsset[] | undefined>
export async function resolveMusicCover(
  musicId: number,
  { isCachedOnly }: { isCachedOnly?: boolean } = {}
): Promise<MediaAsset[] | undefined> {
  const src = isCachedOnly
    ? await musicCoverService.peekCoverUrl(musicId)
    : await musicCoverService.resolveCoverUrl(musicId)
  if (isCachedOnly && src === undefined) return undefined
  if (!src) return await resolveAnimePosterCover(musicId)
  return [
    { id: musicId, mediaType: MUSIC_COVER_MEDIA_TYPE, src, size: 'default' },
  ]
}
