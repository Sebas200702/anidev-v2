/**
 * Episode player island built on Video.js 10 with a custom AniDev UI.
 *
 * @module anime/components/videojs-episode-player
 * @remarks
 * Render with `client:only="react"`: playback needs the browser, and nothing
 * useful renders on the server. Engine: hls.js (`HlsJsVideo`) for HLS sources,
 * native `<Video>` for `mp4` and other non-HLS formats.
 *
 * @see {@link module:anime/components/videojs-episode-player/types}
 */
import { Container } from '@videojs/react'
import { HlsJsVideo } from '@videojs/react/media/hlsjs-video'
import { Video } from '@videojs/react/video'
import { EpisodeChaptersTrack } from './episode-chapters-track'
import { EpisodePlayerControls } from './episode-player-controls'
import { Player } from './episode-player-store'
import type { EpisodePlayerProps } from './episode-player-types'
import { SkipSegmentButton } from './skip-segment-button'

const DEFAULT_SKIPPABLE = ['Opening', 'Ending', 'Recap'] as const

export const EpisodePlayer = ({
  src,
  format = 'hls',
  title,
  subtitles = [],
  loadChapters,
  thumbnailsSrc,
  skippableChapters = DEFAULT_SKIPPABLE,
  nextEpisodeHref,
  languageMenu,
  children,
}: EpisodePlayerProps) => {
  const MediaElement = format.toLowerCase() === 'hls' ? HlsJsVideo : Video

  return (
    <Player>
      <Container
        aria-label={title}
        className="group relative aspect-video w-full overflow-hidden rounded-[2px] bg-black"
      >
        <MediaElement
          src={src}
          playsInline
          crossOrigin="anonymous"
          className="size-full"
        >
          <EpisodeChaptersTrack loadSegments={loadChapters} />
          {thumbnailsSrc && (
            <track
              kind="metadata"
              label="thumbnails"
              src={thumbnailsSrc}
              default
            />
          )}
          {subtitles.map((track) => (
            <track
              key={track.src}
              kind="subtitles"
              src={track.src}
              srcLang={track.srcLang}
              label={track.label}
              default={track.default}
            />
          ))}
        </MediaElement>
        <SkipSegmentButton
          skippable={skippableChapters}
          nextEpisodeHref={nextEpisodeHref}
        />
        <EpisodePlayerControls
          nextEpisodeHref={nextEpisodeHref}
          languageMenu={languageMenu}
        />
        {children}
      </Container>
    </Player>
  )
}
