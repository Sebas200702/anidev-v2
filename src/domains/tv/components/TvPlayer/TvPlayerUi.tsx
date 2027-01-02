/**
 * TvPlayerUi — everything drawn over the video, and the remote.
 *
 * @module domains/tv/components/TvPlayer/TvPlayerUi
 */
import { useBarModel } from '@player/components/EpisodeDockBar/use-bar-model'
import { useOverlayModel } from '@player/components/EpisodeOverlay/use-overlay-model'
import { QueueEndNotice } from '@player/components/QueueEndNotice'
import { playbackControls } from '@player/services/coordinator'
import type { MediaItem } from '@player/types'
import type { DockLinks } from '@player/utils/dock-links'
import { clientText } from '@shared/i18n/translate/client'
import { openEpisode } from '@tv/player/navigate'
import { buildPanel } from '@tv/player/panel-model'
import { getPrompt } from './prompt'
import { TvControls } from './TvControls'
import { TvPanel } from './TvPanel'
import { TvPromptView } from './TvPrompt'
import { useLayers } from './use-layers'
import { useRetryFocus } from './use-retry-focus'
import { usePlayerKeys } from './use-player-keys'
import { usePointer } from './use-pointer'
import { useScrub } from './use-scrub'

export interface TvPlayerUiProps {
  item: MediaItem
  links: DockLinks
}

const openNext = ({ nextHref }: DockLinks): void => {
  if (nextHref) openEpisode(nextHref)
}

export function TvPlayerUi({ item, links }: Readonly<TvPlayerUiProps>) {
  const bar = useBarModel(links)
  const { view, onPointer } = useOverlayModel(links, openNext)
  const scrub = useScrub()
  const prompt = getPrompt(view)
  const isPlaying = bar?.status === 'playing'
  const layers = useLayers(isPlaying && scrub.target === undefined, prompt?.id)
  const { nextHref, previousHref } = links
  const onNext = nextHref ? () => openEpisode(nextHref) : undefined
  const onPrevious = previousHref ? () => openEpisode(previousHref) : undefined
  usePlayerKeys({
    layers,
    scrub,
    prompt,
    onNext: () => onNext?.(),
    onPrevious: () => onPrevious?.(),
    onActivity: onPointer,
  })
  usePointer(layers)
  useRetryFocus(bar?.status === 'error', layers.showControls)

  const number = item.kind === 'episode' ? item.payload.number : 0
  const label = clientText('Episode {number}', { number })
  return (
    <div
      data-tv-player
      data-player-region
      data-layer={layers.layer}
      className="on-media pointer-events-none fixed inset-0 z-20 text-neutral-50 *:data-tv-prompt:pointer-events-auto"
    >
      {layers.layer === 'controls' ? (
        <TvControls
          anime={item.subtitle}
          episode={item.title === label ? label : `${label} · ${item.title}`}
          isPlaying={isPlaying || bar?.status === 'loading'}
          timeline={{
            position: scrub.position,
            duration: scrub.duration,
            sections: bar?.sections ?? [1],
            skippable: bar?.skippable ?? [],
            isChoosing: scrub.target !== undefined,
          }}
          onToggle={playbackControls.toggle}
          onPrevious={onPrevious}
          onNext={onNext}
          onSettings={layers.openSettings}
        />
      ) : null}
      {prompt && layers.layer !== 'settings' ? (
        <TvPromptView prompt={prompt} isRaised={layers.layer === 'controls'} />
      ) : null}
      {layers.layer === 'settings' && bar ? (
        <TvPanel columns={buildPanel(bar.tickets)} />
      ) : null}
      <div className="absolute right-(--tv-safe-x) bottom-10">
        <QueueEndNotice kind="episode" />
      </div>
    </div>
  )
}
