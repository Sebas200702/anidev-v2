/**
 * Source URLs and version/resolution options of a music track.
 *
 * @module domains/player/utils/music-source/util
 * @remarks
 * Files are static and served by the same-origin proxy
 * (`/media/music/{id}/audio|video`); `?version=` and `?resolution=` pick the
 * stored row. The lists come from `GET /api/music/:id/sources`.
 */
import type { MusicSourceInfo, MusicSourceRequest } from './types'

/** Same-origin proxy URL of one version and resolution of a track. */
export const buildMusicSourceUrl = ({
  musicId,
  mode,
  version,
  resolution,
}: MusicSourceRequest): string => {
  const query = new URLSearchParams()
  if (version !== undefined) query.set('version', String(version))
  if (mode === 'video' && resolution) query.set('resolution', resolution)
  const text = query.toString()
  const suffix = text ? `?${text}` : ''
  return `/media/music/${musicId}/${mode}${suffix}`
}

/** Distinct theme versions (v1, v2...) in ascending order. */
export const getVersionOptions = (sources: MusicSourceInfo[]): number[] =>
  [
    ...new Set(
      sources.flatMap(({ version }) => (version === undefined ? [] : [version]))
    ),
  ].sort((a, b) => a - b)

const toHeight = (resolution: string): number => Number.parseInt(resolution, 10)

/** Video resolutions of a version (all of them when `version` is omitted), best first. */
export const getResolutionOptions = (
  sources: MusicSourceInfo[],
  version?: number
): string[] =>
  [
    ...new Set(
      sources.flatMap((source) =>
        source.videoUrl &&
        source.resolution &&
        (version === undefined || source.version === version)
          ? [source.resolution]
          : []
      )
    ),
  ].sort((a, b) => (toHeight(b) || 0) - (toHeight(a) || 0))

/**
 * What the proxy serves for what was left unchosen: the first row that
 * matches, not the best one.
 */
export const getDefaultSource = (
  sources: MusicSourceInfo[],
  { version, resolution }: Pick<MusicSourceRequest, 'version' | 'resolution'>
): { defaultVersion?: number; defaultResolution?: string } => {
  const matching = sources.filter(
    (source) =>
      (version === undefined || source.version === version) &&
      (!resolution || source.resolution === resolution)
  )
  const video = matching.find(({ videoUrl }) => Boolean(videoUrl))
  return {
    defaultVersion: (video ?? matching[0])?.version,
    defaultResolution: video?.resolution,
  }
}

/** What a menu shows for a selection: its resolutions and what plays by default. */
export const getSelectionOptions = (
  sources: MusicSourceInfo[],
  selection: Pick<MusicSourceRequest, 'version' | 'resolution'>
) => ({
  ...getDefaultSource(sources, selection),
  resolutions: getResolutionOptions(sources, selection.version),
})

/** `true` when some source of the version has a video file. */
export const hasVideoSource = (
  sources: MusicSourceInfo[],
  version?: number
): boolean =>
  sources.some(
    (source) =>
      Boolean(source.videoUrl) &&
      (version === undefined || source.version === version)
  )
