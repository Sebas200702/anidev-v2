/**
 * Silent server failover (E5): tries the sources of the chosen language in
 * order and keeps the playback position across the switch.
 *
 * @module domains/player/engines/episode/failover/runner
 * @remarks
 * The viewer never sees a server: a failing source is reported once and the
 * next one opens at the same position. Only when every candidate failed does
 * `open` reject; the shell then shows one generic error with "Reintentar".
 */
import type { EpisodePlaybackSource } from '@player/engines/episode/types'
import {
  INITIAL_SOURCE_FALLBACK_STATE,
  resolveActiveSourceId,
  type SourceFallbackState,
  sourceFallbackReducer,
} from './state'

/** Collaborators of {@link createFailover}. */
export interface FailoverDeps {
  /** Sources of the chosen language option, in fallback order. */
  getCandidates: () => readonly EpisodePlaybackSource[]
  /** Loads `source` at `startAt`; rejects when it cannot play. */
  attach: (source: EpisodePlaybackSource, startAt: number) => Promise<void>
  /** Tells the server a source failed (once per source). */
  report: (source: EpisodePlaybackSource) => void
  /** Thrown when there is nothing left to try. */
  onExhausted: () => Error
}

/** Failover handle. */
export interface Failover {
  /** Opens the active source, failing over on error. */
  open(startAt: number): Promise<EpisodePlaybackSource>
  /** The active source failed while playing: report it and open the next. */
  recover(position: number): Promise<EpisodePlaybackSource>
  /** Manual pick; a manual pick always wins and retries that source. */
  select(id: string): void
  /** Clears failures (language switch, retry). */
  reset(): void
  /** Source that is, or would be, playing. */
  getActive(): EpisodePlaybackSource | undefined
}

/** No answer in time: slow, not necessarily broken. */
const isStall = (error: unknown) =>
  error instanceof Error && error.message === 'startup-stall'

const isAbort = (error: unknown) =>
  error instanceof DOMException && error.name === 'AbortError'

/** Creates the failover state machine of one episode. */
export const createFailover = (deps: FailoverDeps): Failover => {
  let state: SourceFallbackState = INITIAL_SOURCE_FALLBACK_STATE
  const ids = () => deps.getCandidates().map(({ id }) => id)
  const getActive = () => {
    const id = resolveActiveSourceId(state, ids())
    return deps.getCandidates().find((source) => source.id === id)
  }
  const fail = (source: EpisodePlaybackSource) => {
    deps.report(source)
    state = sourceFallbackReducer(state, {
      type: 'fail',
      failedId: source.id,
      available: ids(),
    })
  }
  /** Nothing else of this language is left to try. */
  const isLast = (source: EpisodePlaybackSource) =>
    ids().every((id) => id === source.id || state.failedIds.includes(id))
  const open = async (startAt: number): Promise<EpisodePlaybackSource> => {
    let retried: string | undefined
    for (;;) {
      const source = getActive()
      if (!source || state.isExhausted) throw deps.onExhausted()
      try {
        await deps.attach(source, startAt)
        state = { ...state, selectedId: source.id }
        return source
      } catch (error) {
        if (isAbort(error)) throw error
        if (isStall(error) && isLast(source) && retried !== source.id)
          retried = source.id
        else fail(source)
      }
    }
  }
  return {
    open,
    async recover(position) {
      const source = getActive()
      if (source) fail(source)
      return open(position)
    },
    select(id) {
      state = sourceFallbackReducer(state, { type: 'select', id })
    },
    reset() {
      state = INITIAL_SOURCE_FALLBACK_STATE
    },
    getActive,
  }
}
