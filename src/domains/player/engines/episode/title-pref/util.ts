/**
 * Per-anime speed and server, kept in `localStorage`.
 *
 * @module domains/player/engines/episode/title-pref/util
 * @remarks
 * Only when "Remember my changes in each title" is on. Every access is
 * wrapped in try/catch: storage can be blocked or corrupt.
 */
import { isRememberingTitles } from '@player/services/persistence'

export interface TitlePref {
  /** Speed the viewer chose for this anime. */
  rate?: number
  /** Name of the server the viewer chose for this anime. */
  server?: string
}

const KEY_PREFIX = 'anidev:player:episode-title:'
const RATE_RANGE = { min: 0.25, max: 2 }

/** What is stored for an anime, `{}` when none, unreadable or not kept. */
export const readTitlePref = (malId: number): TitlePref => {
  if (!isRememberingTitles()) return {}
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(`${KEY_PREFIX}${malId}`) ?? 'null'
    )
    if (typeof parsed !== 'object' || parsed === null) return {}
    const { rate, server } = parsed as Record<string, unknown>
    return {
      ...(typeof rate === 'number' &&
        rate >= RATE_RANGE.min &&
        rate <= RATE_RANGE.max && { rate }),
      ...(typeof server === 'string' && server !== '' && { server }),
    }
  } catch {
    return {}
  }
}

/** Merges a change into what is stored for an anime; failures are ignored. */
export const writeTitlePref = (malId: number, change: TitlePref): void => {
  if (!isRememberingTitles()) return
  try {
    localStorage.setItem(
      `${KEY_PREFIX}${malId}`,
      JSON.stringify({ ...readTitlePref(malId), ...change })
    )
  } catch {
    // Storage blocked or full: the choice just does not persist.
  }
}

/** The sources with the remembered server first; same array when none. */
export const preferServer = <T extends { serverName?: string | null }>(
  sources: readonly T[],
  server: string | undefined
): readonly T[] => {
  const index = sources.findIndex((source) => source.serverName === server)
  if (!server || index <= 0) return sources
  return [sources[index] as T, ...sources.filter((_, i) => i !== index)]
}
