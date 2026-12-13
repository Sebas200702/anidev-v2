/**
 * Fetches and reads the lyrics of a track.
 *
 * @module domains/player/services/lyrics/service
 * @remarks
 * `GET /api/music/:id/lyrics?cut=version:<id>` answers the aligned lines of
 * a cut when they exist, otherwise the raw lyrics plus `cutStatus: 'pending'`.
 */
import type { LyricLine } from '@player/utils/lyric-timing'
import type { LyricsData, LyricsResult } from './types'

interface LyricsBody {
  data?: {
    lyrics?: { synced?: boolean; lines?: LyricLine[] } | null
    cutStatus?: string
  }
}

/** Reads an API answer; `undefined` when the track has no lyrics. */
export const parseLyricsResponse = (body: unknown): LyricsData | undefined => {
  const { lyrics, cutStatus } = (body as LyricsBody)?.data ?? {}
  const lines = lyrics?.lines
  if (!lyrics || !lines || lines.length === 0) return undefined
  return {
    lines,
    isSynced:
      lyrics.synced === true &&
      lines.every((line) => typeof line.timeMs === 'number'),
    isPending: cutStatus === 'pending',
  }
}

/** Requests the lyrics of a track (of one version when `versionId` is set). */
export const fetchLyrics = async (
  musicId: number,
  versionId: number | undefined,
  signal?: AbortSignal
): Promise<LyricsResult> => {
  try {
    const cut = versionId === undefined ? '' : `?cut=version:${versionId}`
    const response = await fetch(`/api/music/${musicId}/lyrics${cut}`, {
      signal,
    })
    if (!response.ok) return { status: 'error' }
    const data = parseLyricsResponse(await response.json())
    return data ? { status: 'ready', data } : { status: 'empty' }
  } catch {
    return { status: 'error' }
  }
}
