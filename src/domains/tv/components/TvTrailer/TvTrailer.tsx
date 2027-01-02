/**
 * TvTrailer — the controls of a trailer on the TV.
 *
 * @module domains/tv/components/TvTrailer/TvTrailer
 * @remarks
 * The video is YouTube's, with its own audio and quality: there are no
 * settings to offer, only play and the timeline.
 */
import { playbackControls } from '@player/services/coordinator'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import type { TrailerItem } from '@player/types'
import { clientText } from '@shared/i18n/translate/client'
import { TvControls } from '@tv/components/TvPlayer/TvControls'
import { useLayers } from '@tv/components/TvPlayer/use-layers'
import { usePlayerKeys } from '@tv/components/TvPlayer/use-player-keys'
import { usePointer } from '@tv/components/TvPlayer/use-pointer'
import { useScrub } from '@tv/components/TvPlayer/use-scrub'

export interface TvTrailerProps {
  item: TrailerItem
}

/** A trailer has no other one before or after it. */
const noop = (): void => undefined

export function TvTrailer({ item }: Readonly<TvTrailerProps>) {
  const status = usePlaybackStatus()
  const scrub = useScrub()
  const isPlaying = status === 'playing'
  const layers = useLayers(isPlaying && scrub.target === undefined, undefined)
  usePlayerKeys({
    layers,
    scrub,
    prompt: undefined,
    onNext: noop,
    onPrevious: noop,
    onActivity: noop,
  })
  usePointer(layers)
  return (
    <div
      data-tv-player
      data-player-region
      data-layer={layers.layer}
      className="on-media pointer-events-none fixed inset-0 z-20 text-neutral-50"
    >
      {layers.layer === 'controls' ? (
        <TvControls
          anime={clientText('Trailer')}
          episode={item.title}
          isPlaying={isPlaying || status === 'loading'}
          timeline={{
            position: scrub.position,
            duration: scrub.duration,
            sections: [1],
            skippable: [],
            isChoosing: scrub.target !== undefined,
          }}
          onToggle={playbackControls.toggle}
        />
      ) : null}
    </div>
  )
}
