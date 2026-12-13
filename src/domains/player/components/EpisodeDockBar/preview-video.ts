/**
 * Single shared preview video of the playing episode (E10 fallback).
 *
 * @module domains/player/components/EpisodeDockBar/preview-video
 * @remarks
 * The bubble mounts and unmounts as the pointer enters and leaves the
 * timeline; the hidden video must survive that, so it lives here, keyed by
 * its source, and is released as soon as the episode's preview source changes.
 */
import {
  createVideoPreview,
  type PreviewVideo,
  type VideoPreview,
} from '@player/engines/episode/previews'
import {
  episodeSessionStore,
  patchSession,
} from '@player/engines/episode/session'

let current: { url: string; preview: VideoPreview } | undefined

const release = () => {
  current?.preview.dispose()
  current = undefined
}

if (typeof window !== 'undefined')
  episodeSessionStore.subscribe((state, previous) => {
    if (state.preview !== previous.preview) release()
  })

/** The preview video of `source`, created on first use. */
export const getVideoPreview = (source: PreviewVideo): VideoPreview => {
  if (current?.url === source.url) return current.preview
  release()
  const preview = createVideoPreview(source, {
    onUnavailable: () => patchSession({ preview: { kind: 'none' } }),
  })
  current = { url: source.url, preview }
  return preview
}
