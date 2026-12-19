/**
 * HEAD probe of predicted sibling variants.
 *
 * @module domains/streaming/services/variant-probe/probe
 */
import { isSafePublicHostname } from '@streaming/hosts'
import type { SiblingCandidate } from '@streaming/playlist/quality'
import { PLAYLIST_CONTENT_TYPE, TRANSIENT_STATUS_FLOOR } from './constants'
import type { HeadFetch, ProbeOutcome } from './types'

type Verdict = 'alive' | 'dead' | 'unknown'

const judge = async (url: string, headFetch: HeadFetch): Promise<Verdict> => {
  try {
    const { status, headers } = await headFetch(url)
    if (status === 429 || status >= TRANSIENT_STATUS_FLOOR) return 'unknown'
    const type = headers.get('content-type') ?? ''
    return status === 200 && PLAYLIST_CONTENT_TYPE.test(type) ? 'alive' : 'dead'
  } catch {
    return 'unknown'
  }
}

const hostOf = (url: string): string | undefined => {
  try {
    return new URL(url).host
  } catch {
    return undefined
  }
}

/**
 * Probes candidate sibling playlists in parallel.
 *
 * @remarks Guards first, then network. The source host must pass the upstream
 * host policy before any HEAD is sent, and only candidates on exactly that
 * host are probed. A candidate counts as alive only on `200` with an `mpegurl`
 * content type; an error, timeout, `429` or `5xx` marks the outcome
 * incomplete.
 *
 * @param candidates - Predicted siblings (at most 4)
 * @param headFetch - HEAD transport
 * @param sourceUrl - URL of the known playlist, whose host every candidate
 * must share
 * @returns The live siblings (candidate order) and whether the answer is final
 */
export const probeSiblings = async (
  candidates: readonly SiblingCandidate[],
  headFetch: HeadFetch,
  sourceUrl: string
): Promise<ProbeOutcome> => {
  const sourceHost = hostOf(sourceUrl)
  if (!sourceHost || !isSafePublicHostname(new URL(sourceUrl).hostname)) {
    return { alive: [], complete: false }
  }
  const sameHost = candidates.filter(({ url }) => hostOf(url) === sourceHost)
  const verdicts = await Promise.all(
    sameHost.map(({ url }) => judge(url, headFetch))
  )
  return {
    alive: sameHost.filter((_candidate, at) => verdicts[at] === 'alive'),
    complete: verdicts.every((verdict) => verdict !== 'unknown'),
  }
}
