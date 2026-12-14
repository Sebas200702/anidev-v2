/**
 * MusicExtras — store-connected A–B loop markers for the music timeline.
 * The sleep timer and the loop are set in the settings aside.
 *
 * @module domains/player/components/MusicExtras/MusicExtras
 */
import { useMusicExtras } from '@player/services/music-extras'
import { usePlaybackDuration } from '@player/stores/use-player-store'
import { LoopMarkers } from './LoopMarkers'

/** Loop markers for the timeline's overlay slot. */
export function MusicLoopMarkers() {
  const loop = useMusicExtras((state) => state.loop)
  const duration = usePlaybackDuration()
  return <LoopMarkers a={loop.a} b={loop.b} duration={duration} />
}
