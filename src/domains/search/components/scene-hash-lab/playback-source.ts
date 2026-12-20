/**
 * Resolves and plays an episode through the app's own pipeline: the playback
 * endpoint returns signed same-origin `/api/stream/...` HLS URLs, played with
 * hls.js exactly like the episode player does.
 *
 * @module domains/search/components/scene-hash-lab/playback-source
 */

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

/** Attaches `url` to `video`; resolves with a disposer once the manifest parsed. */
export const attachHls = async (
  video: HTMLVideoElement,
  url: string
): Promise<() => void> => {
  const { default: Hls } = await import('hls.js')
  if (!Hls.isSupported()) {
    video.src = url
    return () => video.removeAttribute('src')
  }
  const hls = new Hls()
  await new Promise<void>((resolve, reject) => {
    hls.on(Hls.Events.MANIFEST_PARSED, () => resolve())
    hls.on(Hls.Events.ERROR, (_e, d) => {
      if (d.fatal) reject(new Error(d.details))
    })
    hls.loadSource(url)
    hls.attachMedia(video)
  })
  return () => hls.destroy()
}
