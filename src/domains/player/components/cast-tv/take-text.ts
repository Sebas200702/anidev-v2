/**
 * Takes the text track out of a request, for this screen to draw it.
 *
 * @module domains/player/components/cast-tv/take-text
 */
import type { TvEvent } from '@player/cast/tv-screen'
import { takeTextTrack } from '@player/cast/tv-tracks'
import type { LoadRequest, PlayerManager } from './sdk-types'

export const createTakeText = (
  player: PlayerManager,
  subtitles: { load(url: string | undefined): unknown },
  dispatch: (event: TvEvent) => void
) => {
  let shown: string | undefined
  return (request: LoadRequest, isEdit = false) => {
    const { activeTrackIds, url, label } = takeTextTrack(
      request.activeTrackIds,
      request.media?.tracks ?? player.getMediaInformation()?.tracks
    )
    request.activeTrackIds = activeTrackIds
    subtitles.load(url)
    dispatch({ type: 'text', isOn: !!url })
    if (isEdit && url !== shown)
      dispatch({ type: 'subtitles', label, now: Date.now() })
    shown = url
    return request
  }
}
