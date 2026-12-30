/**
 * What the public catalog knows about the episode on and its anime.
 *
 * @module domains/party/components/RoomNow/use-room-blocks
 */
import { mapEpisodePageBlocks } from '@anime/mappers/episode-page-blocks'
import type {
  AnimeDetails,
  AnimeEpisodeDetail,
  AnimeFullDetails,
} from '@anime/types'
import { pageLocale, readMessages } from '@shared/i18n/client'
import type { MediaItem } from '@player/types'
import { useJson } from './use-json'

/** The blocks of the episode page, once the anime and the episode answer. */
export const useRoomBlocks = (item: MediaItem | undefined) => {
  const episodeItem = item?.kind === 'episode' ? item : undefined
  const base = episodeItem
    ? `/api/anime/${episodeItem.payload.malId}`
    : undefined
  const episode = useJson<AnimeEpisodeDetail>(
    base && `${base}/episodes/${episodeItem?.payload.number}`
  )
  const anime = useJson<AnimeDetails>(base)
  const full = useJson<AnimeFullDetails>(base && `${base}/full`)
  const blocks =
    episode && anime?.title
      ? mapEpisodePageBlocks({
          episode,
          anime,
          full,
          locale: pageLocale(),
          catalog: readMessages('catalog', {}),
        })
      : null
  return { episode, entity: blocks?.entity, context: blocks?.context }
}
