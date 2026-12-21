/**
 * Loads the version and resolution options of a track into the session.
 *
 * @module domains/player/engines/audio/sources
 * @remarks
 * Options come from `GET /api/music/:id/sources`. A failure only leaves the
 * menus without options: the track still plays from its default files.
 */
import {
  getResolutionOptions,
  getVersionOptions,
  hasVideoSource,
  type MusicSourceInfo,
} from '@player/utils/music-source'
import { patchMusicSession, type MusicSession } from './session'

/** Row of `/sources` the engine keeps. */
export type SourceRow = MusicSourceInfo & { versionId?: number }

/** Fetches the rows of a track; resolves `[]` on any failure. */
export const fetchMusicSources = async (
  musicId: number,
  signal?: AbortSignal
): Promise<SourceRow[]> => {
  try {
    const response = await fetch(`/api/music/${musicId}/sources`, { signal })
    if (!response.ok) return []
    const body = (await response.json()) as {
      data?: { sources?: SourceRow[] }
    }
    return body.data?.sources ?? []
  } catch {
    return []
  }
}

/** Writes the options of `rows` into the session for the playing version. */
export const applySourceOptions = (
  rows: SourceRow[],
  version: number | undefined,
  patch: (change: Partial<MusicSession>) => void = patchMusicSession
): void => {
  const versions = getVersionOptions(rows)
  const versionIds: Record<number, number> = {}
  for (const { version: number, versionId } of rows)
    if (number !== undefined && versionId !== undefined)
      versionIds[number] = versionId
  patch({
    versions,
    versionIds,
    resolutions: getResolutionOptions(rows, version),
    hasVideo: rows.length === 0 || hasVideoSource(rows, version),
  })
}
