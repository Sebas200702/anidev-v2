/**
 * `<track kind="chapters">` fed by AniSkip segments for the playing video.
 *
 * @module anime/components/videojs-episode-player/episode-chapters-track
 * @remarks
 * Must render inside the player (it reads the media duration from the store)
 * and as a child of the video element.
 */
import {
  type ChaptersLoader,
  useEpisodeChaptersSrc,
} from './use-episode-chapters-src'

interface EpisodeChaptersTrackProps {
  readonly loadSegments?: ChaptersLoader
}

export const EpisodeChaptersTrack = ({
  loadSegments,
}: EpisodeChaptersTrackProps) => {
  const src = useEpisodeChaptersSrc(loadSegments)
  return src ? <track kind="chapters" src={src} srcLang="en" default /> : null
}
