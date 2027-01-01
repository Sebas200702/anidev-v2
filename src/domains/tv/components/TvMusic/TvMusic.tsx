/**
 * TvMusic — a song on the TV: cover, lyrics, timeline and buttons.
 *
 * @module domains/tv/components/TvMusic/TvMusic
 * @remarks
 * The lyrics are the ones of the site, drawn in the slot the media layer
 * keeps over the artwork. When the song ends the queue goes on by itself and
 * the page follows it (see `use-tv-dock`).
 */
import { LyricsStage } from '@player/components/LyricsStage'
import { playbackControls } from '@player/services/coordinator'
import { useLyricsPrefs } from '@player/services/lyrics'
import { usePlaybackStatus } from '@player/stores/use-player-store'
import type { MusicItem } from '@player/types'
import { clientText } from '@shared/i18n/translate/client'
import {
  IconPlaylist,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconPlayerSkipBackFilled,
  IconPlayerSkipForwardFilled,
} from '@tabler/icons-react'
import { TvControl } from '@tv/components/TvPlayer/TvControl'
import { TvTimeline } from '@tv/components/TvPlayer/TvTimeline'
import { useRetryFocus } from '@tv/components/TvPlayer/use-retry-focus'
import { useScrub } from '@tv/components/TvPlayer/use-scrub'
import { TvQueue, useQueueLayer } from '@tv/components/TvQueue'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { playNextSong } from './next-song'
import { TvSongLinks } from './TvSongLinks'
import { TvSongTitle } from './TvSongTitle'
import { useMusicRemote } from './use-music-remote'

export interface TvMusicProps {
  item: MusicItem
  /** Slot over the artwork, for the lyrics. */
  overlay: HTMLElement | null
  /** Pages the song leads to, when they exist. */
  artistHref?: string
  animeHref?: string
}

const focusPlay = (): void =>
  document
    .querySelector<HTMLElement>('[data-tv-player] [data-tv-control="play"]')
    ?.focus({ preventScroll: true })

export function TvMusic({
  item,
  overlay,
  artistHref,
  animeHref,
}: Readonly<TvMusicProps>) {
  const status = usePlaybackStatus()
  const scrub = useScrub()
  const [isLast, setIsLast] = useState(false)
  const onNext = () =>
    void playNextSong(item).then((isDone) => setIsLast(!isDone))
  // The lyrics view already has the cover and the title.
  const hasStage =
    useLyricsPrefs((state) => state.isVisible) && status !== 'error'
  const queue = useQueueLayer()
  useMusicRemote({
    scrub,
    onNext,
    onCloseQueue: queue.isOpen ? queue.close : undefined,
  })
  useRetryFocus(status === 'error', focusPlay)
  useEffect(focusPlay, [])
  const isPlaying = status === 'playing' || status === 'loading'
  return (
    <>
      {overlay && hasStage
        ? createPortal(
            <div className="absolute inset-x-0 top-0 bottom-34">
              <LyricsStage />
            </div>,
            overlay
          )
        : null}
      <div
        data-tv-player
        data-player-region
        className="on-media pointer-events-none fixed inset-0 z-20 text-neutral-50"
      >
        <div className="bg-surface pointer-events-auto absolute inset-x-0 bottom-0 flex min-h-34 flex-col gap-3 px-(--tv-safe-x) pt-4 pb-(--tv-safe-y)">
          <TvSongTitle item={item} isHidden={hasStage} />
          <TvTimeline
            position={scrub.position}
            duration={scrub.duration}
            sections={[1]}
            skippable={[]}
            isChoosing={scrub.target !== undefined}
          />
          <div data-tv-zone="row" className="flex items-center gap-2">
            <TvControl
              name="play"
              label={isPlaying ? clientText('Pause') : clientText('Play')}
              icon={isPlaying ? IconPlayerPauseFilled : IconPlayerPlayFilled}
              onPress={playbackControls.toggle}
            />
            <TvControl
              name="previous"
              label={clientText('Start over')}
              icon={IconPlayerSkipBackFilled}
              onPress={() => playbackControls.seek(0)}
            />
            <TvControl
              name="next"
              label={clientText('Next song')}
              icon={IconPlayerSkipForwardFilled}
              onPress={onNext}
            />
            <TvControl
              name="queue"
              label={clientText('Up next')}
              icon={IconPlaylist}
              onPress={queue.open}
            />
            <TvSongLinks artistHref={artistHref} animeHref={animeHref} />
            <p role="status" className="text-15 pl-3 text-neutral-300">
              {isLast ? clientText('There are no similar songs.') : null}
            </p>
          </div>
        </div>
        {queue.isOpen ? (
          <TvQueue
            emptyText={clientText('When this song ends, a similar one plays.')}
            onPick={queue.pick}
            onClose={queue.close}
          />
        ) : null}
      </div>
    </>
  )
}
