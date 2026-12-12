/**
 * Watch-page section for the Video.js episode player.
 *
 * @module anime/components/videojs-episode-player/watch-episode-player
 * @remarks
 * Takes the playback props of the hls.js `EpisodePlayer` (signed same-origin
 * sources, provider subtitle tracks) plus the language options the server
 * derived for the episode. The viewer chooses a language, not a server: the
 * initial option comes from `chooseInitialLanguage`, and when its active
 * source fails fatally the player falls back to the next candidate of the
 * same option (it never crosses kind), resuming at the same position (`useSourceFallback`). Once all
 * of them failed it says so and offers the next available kind and lets the viewer retry or switch.
 * Servers live under "Avanzado" in the player's Idioma menu.
 */
import { useCallback, useMemo } from 'react'
import { EpisodePlayer } from './episode-player'
import type {
  LanguageMenuModel,
  WatchEpisodePlayerProps,
} from './episode-player-types'
import { ExhaustedStage } from './exhausted-stage'
import { languageKey } from '@player/engines/episode/languages'
import { fetchSkipSegments } from '@player/engines/episode/chapters'
import { SourceErrorWatcher } from './source-error-watcher'
import { SubtitleTrackSync } from './subtitle-track-sync'
import { toPlayerSubtitles } from '@player/engines/episode/languages'
import { useLanguageSelection } from './use-language-selection'
import { usePlaybackHydration } from './use-playback-hydration'
import { WatchEpisodeHeader } from './watch-episode-header'
import { WatchProgressSync } from './watch-progress-sync'

const emptyStage =
  'grid aspect-video w-full place-items-center rounded-[2px] bg-black px-6 text-center font-label text-sm text-neutral-300'

export const WatchEpisodePlayer = ({
  malId,
  episodeId,
  episodeNumber,
  episodeTitle,
  sources: initialSources,
  subtitles: initialSubtitles,
  languages: initialLanguages,
  pending = false,
  playbackUrl,
  preferredLanguage,
  initialTime,
  animeTitle,
  duration,
  aired,
  previousEpisodeHref,
  nextEpisodeHref,
}: WatchEpisodePlayerProps) => {
  const initial = {
    sources: initialSources,
    subtitles: initialSubtitles,
    languages: initialLanguages,
  }
  const { sources, subtitles, languages, isHydrating } = usePlaybackHydration({
    initial,
    pending,
    playbackUrl,
  })
  const everySource = useMemo(() => [...sources.sub, ...sources.dub], [sources])
  const { selected, candidates, fallback, select } = useLanguageSelection({
    languages,
    sources: everySource,
    preferredLanguage,
  })
  const { source } = fallback
  const selectedKey = selected ? languageKey(selected) : null

  const loadChapters = useCallback(
    (durationSeconds: number, signal: AbortSignal) =>
      fetchSkipSegments(malId, episodeNumber, durationSeconds, signal),
    [malId, episodeNumber]
  )

  const languageMenu: LanguageMenuModel = {
    languages,
    selectedKey,
    onSelect: select,
    servers: candidates.map(({ id, serverName }, index) => ({
      id,
      name: serverName ?? `Servidor ${index + 1}`,
    })),
    activeServerId: source?.id ?? null,
    onServerSelect: fallback.selectSource,
  }

  // Tracks only over a `sub` option; hardsub and dub never get one.
  const playerSubtitles =
    selected?.kind === 'sub'
      ? toPlayerSubtitles(subtitles, selected?.language)
      : []
  const activeTrack = playerSubtitles.find(
    ({ default: isDefault }) => isDefault
  )
  const title = episodeTitle || `Episode ${episodeNumber}`

  const emptyMessage = isHydrating
    ? 'Cargando más fuentes…'
    : 'Todavía no hay una fuente de reproducción disponible para este episodio.'

  const renderStage = () => {
    if (selected && source && !fallback.isExhausted)
      return (
        <EpisodePlayer
          key={source.id}
          src={source.url}
          format={source.format}
          title={title}
          subtitles={playerSubtitles}
          languageMenu={languageMenu}
          loadChapters={loadChapters}
          nextEpisodeHref={nextEpisodeHref}
        >
          <SourceErrorWatcher onFatalError={fallback.reportFailure} />
          <SubtitleTrackSync trackLabel={activeTrack?.label ?? null} />
          <WatchProgressSync
            malId={malId}
            episodeId={episodeId}
            episodeNumber={episodeNumber}
            initialTime={fallback.resumeTime ?? initialTime}
          />
        </EpisodePlayer>
      )
    if (fallback.isExhausted)
      return (
        <ExhaustedStage
          languages={languages}
          selectedKey={selectedKey}
          onSelect={select}
          onRetry={fallback.reset}
        />
      )
    return (
      <output aria-live="polite" className={emptyStage}>
        {emptyMessage}
      </output>
    )
  }

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {renderStage()}

      <WatchEpisodeHeader
        animeTitle={animeTitle}
        episodeNumber={episodeNumber}
        title={title}
        duration={duration}
        aired={aired}
        previousEpisodeHref={previousEpisodeHref}
        nextEpisodeHref={nextEpisodeHref}
      />
    </section>
  )
}
