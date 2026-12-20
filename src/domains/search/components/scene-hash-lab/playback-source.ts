/**
 * Resolves and plays an episode through the app's own pipeline: the playback
 * endpoint returns signed same-origin `/api/stream/...` HLS URLs, played with
 * hls.js exactly like the episode player does.
 *
 * @module domains/search/components/scene-hash-lab/playback-source
 */
import type Hls from 'hls.js'

interface PlaybackSource {
  id: string
  format: string
  url: string
  priority: number
}

/** HLS candidates (sub first, then dub), best priority first. */
export const loadHlsSources = async (
  malId: number,
  episode: number
): Promise<PlaybackSource[]> => {
  const res = await fetch(`/api/anime/${malId}/episodes/${episode}/playback`)
  if (!res.ok) throw new Error(`playback endpoint answered ${res.status}`)
  const { data } = (await res.json()) as {
    data: { playback: { sub: PlaybackSource[]; dub: PlaybackSource[] } }
  }
  return [...data.playback.sub, ...data.playback.dub]
    .filter((s) => s.format === 'hls')
    .sort((a, b) => a.priority - b.priority)
}

/** An attached stream: the disposer and the hls.js instance (if any). */
export interface HlsHandle {
  dispose: () => void
  hls: Hls | null
  /** Calls `cb` on every level switch (no-op without hls.js). */
  onSwitch: (cb: () => void) => void
}

/** Attaches `url` to `video`; resolves once the manifest parsed. */
export const attachHls = async (
  video: HTMLVideoElement,
  url: string
): Promise<HlsHandle> => {
  const { default: Hls } = await import('hls.js')
  if (!Hls.isSupported()) {
    video.src = url
    return {
      dispose: () => video.removeAttribute('src'),
      hls: null,
      onSwitch: () => {},
    }
  }
  const hls = new Hls({ capLevelToPlayerSize: false })
  await new Promise<void>((resolve, reject) => {
    hls.on(Hls.Events.MANIFEST_PARSED, () => resolve())
    hls.on(Hls.Events.ERROR, (_e, d) => {
      if (d.fatal) reject(new Error(d.details))
    })
    hls.loadSource(url)
    hls.attachMedia(video)
  })
  return {
    dispose: () => hls.destroy(),
    hls,
    onSwitch: (cb) => void hls.on(Hls.Events.LEVEL_SWITCHED, cb),
  }
}

/** Tries `sources` in order; returns the first that attaches plus its id. */
export const attachFirst = async (
  video: HTMLVideoElement,
  sources: PlaybackSource[],
  onFail: (id: string) => void
): Promise<{ handle: HlsHandle; id: string }> => {
  for (const s of sources) {
    try {
      return { handle: await attachHls(video, s.url), id: s.id }
    } catch {
      onFail(s.id)
    }
  }
  throw new Error('no playable HLS source')
}
