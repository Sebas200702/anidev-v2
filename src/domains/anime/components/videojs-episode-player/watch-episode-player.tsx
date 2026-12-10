/**
 * Watch-page section for the Video.js episode player.
 *
 * @module anime/components/videojs-episode-player/watch-episode-player
 * @remarks
 * Takes the same playback props as the hls.js `EpisodePlayer` (signed
 * same-origin sources grouped by audio, provider subtitle tracks) plus the
 * episode header data. Changing audio or source remounts the player on the
 * new URL. When the active source fails fatally the player falls back to the
 * next source of the same audio by priority, resuming at the same position
 * (`useSourceFallback`); once all of them failed it says so and leaves the
 * picker to retry by hand.
 */
import { useCallback, useMemo, useState } from 'react'
import {
  resolveInitialAudio,
  sortSourcesByPriority,
} from '../episode-player/playback-controller'
import type { AudioTrackGroup } from '../episode-player/types'
import { EpisodePlayer } from './episode-player'
import type { WatchEpisodePlayerProps } from './episode-player-types'
import { fetchSkipSegments } from './skip-times-client'
import { SourceErrorWatcher } from './source-error-watcher'
import { SourcePicker } from './source-picker'
import { toPlayerSubtitles } from './subtitle-languages'
import { useSourceFallback } from './use-source-fallback'
import { WatchEpisodeHeader } from './watch-episode-header'
import { WatchProgressSync } from './watch-progress-sync'

const emptyStage =
  'grid aspect-video w-full place-items-center rounded-[2px] bg-black px-6 text-center font-label text-sm text-neutral-300'

export const WatchEpisodePlayer = ({
  malId,
  episodeId,
  episodeNumber,
  episodeTitle,
  sources,
  subtitles,
  initialTime,
  animeTitle,
  duration,
  aired,
  previousEpisodeHref,
  nextEpisodeHref,
}: WatchEpisodePlayerProps) => {
  const [audio, setAudio] = useState<AudioTrackGroup | null>(() =>
    resolveInitialAudio(sources)
  )

  const loadChapters = useCallback(
    (durationSeconds: number, signal: AbortSignal) =>
      fetchSkipSegments(malId, episodeNumber, durationSeconds, signal),
    [malId, episodeNumber]
  )

  const available = useMemo(
    () => (audio ? sortSourcesByPriority(sources[audio]) : []),
    [audio, sources]
  )
  const fallback = useSourceFallback(available)
  const { source } = fallback
  const audioGroups = (['sub', 'dub'] as const).filter(
    (group) => sources[group].length > 0
  )
  const title = episodeTitle || `Episode ${episodeNumber}`

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {audio && source && !fallback.isExhausted ? (
        <EpisodePlayer
          key={source.id}
          src={source.url}
          format={source.format}
          title={title}
          subtitles={
            audio === 'sub' && source.subtitleType !== 'hardsub'
              ? toPlayerSubtitles(subtitles)
              : []
          }
          loadChapters={loadChapters}
          nextEpisodeHref={nextEpisodeHref}
        >
          <SourceErrorWatcher onFatalError={fallback.reportFailure} />
          <WatchProgressSync
            malId={malId}
            episodeId={episodeId}
            episodeNumber={episodeNumber}
            initialTime={fallback.resumeTime ?? initialTime}
          />
        </EpisodePlayer>
      ) : (
        <div role="status" className={emptyStage}>
          {fallback.isExhausted
            ? 'None of the sources for this audio could be played right now. Pick one below to try again.'
            : 'No playback source available for this episode yet.'}
        </div>
      )}

      <WatchEpisodeHeader
        animeTitle={animeTitle}
        episodeNumber={episodeNumber}
        title={title}
        duration={duration}
        aired={aired}
        previousEpisodeHref={previousEpisodeHref}
        nextEpisodeHref={nextEpisodeHref}
      />

      {audio && source && (
        <SourcePicker
          audioGroups={audioGroups}
          audio={audio}
          onAudioChange={(group) => {
            setAudio(group)
            fallback.reset()
          }}
          sources={available}
          activeSourceId={source.id}
          onSourceChange={fallback.selectSource}
        />
      )}
    </section>
  )
}
