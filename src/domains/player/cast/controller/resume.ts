/**
 * Takes back a session left open, once per page.
 *
 * @module domains/player/cast/controller/resume
 */
import type {
  BackendHooks,
  CastBackend,
  CastBackendId,
  CastControl,
} from '@player/cast/types'
import type { CastTarget } from '@player/types'

interface ResumeDeps {
  backends: readonly CastBackend[]
  hooksFor: (id: CastBackendId) => BackendHooks
  isDriving: () => boolean
  adopt: (control: CastControl) => void
}

/** Asks every backend the first time there is media to compare with. */
export const createResume = (deps: ResumeDeps) => {
  let isAsked = false
  return (target: CastTarget): void => {
    if (isAsked || deps.isDriving()) return
    isAsked = true
    for (const backend of deps.backends)
      void backend
        .resume?.(target, deps.hooksFor(backend.id))
        .then((next) => {
          if (next && !deps.isDriving()) deps.adopt(next)
        })
        // Nothing to take back: the button still connects.
        .catch(() => undefined)
  }
}
