/**
 * Watch-page section for the Video.js episode player.
 *
 * @module anime/components/videojs-episode-player/watch-episode-player
 * @remarks
 * Takes the same playback props as the hls.js `EpisodePlayer` (signed
 * same-origin sources grouped by audio, provider subtitle tracks) plus the
 * episode header data. Changing audio or source remounts the player on the
 * new URL.
 */
import { useCallback, useState } from 'react'
import {
  resolveInitialAudio,
  sortSourcesByPriority,
} from '../episode-player/playback-controller'
import type { AudioTrackGroup } from '../episode-player/types'
import { EpisodePlayer } from './episode-player'
import type { WatchEpisodePlayerProps } from './episode-player-types'
import { fetchSkipSegments } from './skip-times-client'
import { SourcePicker } from './source-picker'
import { toPlayerSubtitles } from './subtitle-languages'
import { WatchProgressSync } from './watch-progress-sync'

const navButton =
  'flex h-11 items-center rounded-[2px] border-2 px-4 font-label text-xs uppercase tracking-[0.18em] transition-colors'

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
  const [sourceId, setSourceId] = useState<number | null>(null)

  const loadChapters = useCallback(
    (durationSeconds: number, signal: AbortSignal) =>
      fetchSkipSegments(malId, episodeNumber, durationSeconds, signal),
    [malId, episodeNumber]
  )

  const available = audio ? sortSourcesByPriority(sources[audio]) : []
  const source =
    available.find((candidate) => candidate.id === sourceId) ?? available[0]
  const audioGroups = (['sub', 'dub'] as const).filter(
    (group) => sources[group].length > 0
  )
  const title = episodeTitle || `Episode ${episodeNumber}`

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {audio && source ? (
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
          <WatchProgressSync
            malId={malId}
            episodeId={episodeId}
            episodeNumber={episodeNumber}
            initialTime={initialTime}
          />
        </EpisodePlayer>
      ) : (
        <div className="grid aspect-video w-full place-items-center rounded-[2px] bg-black font-label text-sm text-neutral-300">
          No playback source available for this episode yet.
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="font-label text-[10px] uppercase tracking-[0.2em] text-brand-300">
            {animeTitle} · Episode {episodeNumber}
          </span>
          <h1 className="font-heading text-2xl font-bold leading-tight text-neutral-50">
            {title}
          </h1>
          {(duration || aired) && (
            <p className="flex gap-2.5 text-[13px] text-neutral-400">
              {duration && <span>{duration}</span>}
              {duration && aired && <span aria-hidden="true">·</span>}
              {aired && <span>{aired}</span>}
            </p>
          )}
        </div>
        <nav aria-label="Episodes" className="flex flex-none gap-2.5">
          {previousEpisodeHref && (
            <a
              href={previousEpisodeHref}
              className={`${navButton} border-neutral-400 text-neutral-50 hover:border-neutral-50`}
            >
              ‹ Previous
            </a>
          )}
          {nextEpisodeHref && (
            <a
              href={nextEpisodeHref}
              className={`${navButton} border-brand-700 bg-brand-700 text-neutral-50 shadow-[4px_4px_0_var(--color-brand-800)] hover:bg-brand-800`}
            >
              Next ›
            </a>
          )}
        </nav>
      </div>

      {audio && source && (
        <SourcePicker
          audioGroups={audioGroups}
          audio={audio}
          onAudioChange={(group) => {
            setAudio(group)
            setSourceId(null)
          }}
          sources={available}
          activeSourceId={source.id}
          onSourceChange={setSourceId}
        />
      )}
    </section>
  )
}
