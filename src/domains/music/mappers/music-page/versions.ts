/**
 * @module domains/music/mappers/music-page/versions
 * @remarks Versions and resolutions of a song, ready for the "Versiones" block.
 */
import type { MusicDetails } from '@music/types/music-details-types'
import type { MusicPageVersion } from './types'

/** A bare number (`720`) reads as `720p`; other labels stay as stored. */
const getResolutionLabel = (resolution: string): string =>
  /^\d+$/.test(resolution) ? `${resolution}p` : resolution

/** `1080p` → 1080; labels without a number (`audio`) sort last. */
const getResolutionHeight = (label: string): number =>
  Number.parseInt(label, 10) || 0

/**
 * Maps the stored versions: every resolution with the files it has, best
 * resolution first. A resolution with neither audio nor video is dropped, and
 * so is a version left with none.
 */
export const mapVersions = (
  versions: MusicDetails['versions']
): MusicPageVersion[] =>
  versions
    .map(({ version, resolutions }) => ({
      number: version,
      label: `Versión ${version}`,
      resolutions: resolutions
        .map(({ resolution, audioUrl, videoUrl }) => ({
          label: getResolutionLabel(resolution),
          value: resolution,
          hasAudio: audioUrl !== '',
          hasVideo: videoUrl !== '',
        }))
        .filter(({ hasAudio, hasVideo }) => hasAudio || hasVideo)
        .sort(
          (first, second) =>
            getResolutionHeight(second.label) - getResolutionHeight(first.label)
        ),
    }))
    .filter(({ resolutions }) => resolutions.length > 0)
    .sort((first, second) => first.number - second.number)

/** `1080p · 720p`: the distinct resolutions across versions, best first. */
export const getResolutionsLabel = (
  versions: MusicPageVersion[]
): string | undefined => {
  const labels = new Set(
    versions.flatMap(({ resolutions }) => resolutions.map(({ label }) => label))
  )
  if (labels.size === 0) return undefined
  return [...labels]
    .sort(
      (first, second) =>
        getResolutionHeight(second) - getResolutionHeight(first)
    )
    .join(' · ')
}
