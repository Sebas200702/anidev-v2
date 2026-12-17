/**
 * AniSkip intervals of an episode, through the app's skip-times service.
 *
 * @module scripts/scene-index/skip-times
 *
 * @remarks
 * Goes through `GET /api/anime/:malId/episodes/:number/skip-times` (the
 * `skipTimesService` behind it matches AniSkip cuts to the video length and
 * caches the answer), paced like the other API calls of the indexer. The
 * service folds `mixed-op`/`mixed-ed` into Opening/Ending and `recap` is
 * ignored here. Fail-soft: any error means "no intervals".
 */
import { getJson } from './resolve-source'
import type { SkipInterval } from './segment-skip'

interface SkipTimesBody {
  data: {
    segments: { kind: string; startSeconds: number; endSeconds: number }[]
  }
}

const TYPE = { Opening: 'op', Ending: 'ed' } as const

export const fetchSkipIntervals = async (
  malId: number,
  ep: number,
  durationSec: number
): Promise<SkipInterval[]> => {
  try {
    const body = await getJson<SkipTimesBody>(
      `/api/anime/${malId}/episodes/${ep}/skip-times?duration=${durationSec.toFixed(1)}`,
      15_000
    )
    return body.data.segments.flatMap((s) =>
      s.kind in TYPE && s.endSeconds > s.startSeconds
        ? [
            {
              type: TYPE[s.kind as keyof typeof TYPE],
              startSec: s.startSeconds,
              endSec: s.endSeconds,
            },
          ]
        : []
    )
  } catch (e) {
    console.error(`[skip-times] ${malId} ep${ep}: ${(e as Error).message}`)
    return []
  }
}
