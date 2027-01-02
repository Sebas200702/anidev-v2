/**
 * The control of one Google Cast session.
 *
 * @module domains/player/cast/backends/google-control
 */
import { DEFAULT_RECEIVER_APP_ID } from '@player/cast/constants'
import type { CastSettings } from '@player/cast/engine/settings'
import { pageTvDeps, withTvScreen } from '@player/cast/tv-link'
import type { CastControl } from '@player/cast/types'
import type { CastMemory } from './google-resume'
import { createGoogleControl } from './google-session'
import type { CastGlobals, CastSessionLike } from './sdk-types'

interface ControlOptions {
  appId: string
  settings: CastSettings
  memory: CastMemory
}

/** The control of `session`, feeding our screen when it is on the TV. */
export const controlOf = (
  globals: CastGlobals,
  session: CastSessionLike,
  { appId, settings, memory }: ControlOptions
): CastControl => {
  const base = createGoogleControl(globals)
  // The stock receiver has no AniDev screen to feed.
  const control =
    appId === DEFAULT_RECEIVER_APP_ID
      ? base
      : withTvScreen(base, session, pageTvDeps(settings))
  return {
    ...control,
    end() {
      memory.clear()
      control.end()
    },
  }
}
