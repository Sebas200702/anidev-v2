/**
 * Pure state machine behind the cast button.
 *
 * @module domains/player/cast/availability/util
 * @remarks
 * Three backends report on their own schedule (Remote Playback and AirPlay
 * from the browser, Google Cast only once its SDK was asked). The machine
 * folds them into one phase the button renders: hidden when no target is
 * reachable, available, connecting or connected.
 */
import { clientText } from '@shared/i18n/translate/client'
import type {
  CastBackendId,
  CastEvent,
  CastPhase,
  CastState,
} from '@player/cast/types'

/** Nothing known yet: the button is hidden. */
export const INITIAL_CAST_STATE: CastState = {
  availability: { remote: 'no', airplay: 'no', google: 'no' },
}

/**
 * Order the button tries backends in. Google Cast comes first: the page
 * sends the receiver the stream URL itself. Remote Playback is last because
 * Chrome (Android included) can only hand the TV the element's `src`, a
 * `blob:` MediaSource URL whenever hls.js plays: the TV connects and shows
 * the Cast logo with nothing to play.
 */
const PRIORITY: readonly CastBackendId[] = ['google', 'airplay', 'remote']

const canUse = (state: CastState, backend: CastBackendId): boolean => {
  const value = state.availability[backend]
  // Google Cast cannot say without its SDK: offer it until it answers `no`.
  return value === 'yes' || (backend === 'google' && value === 'unknown')
}

/** Folds one event into the state. */
export const reduceCast = (state: CastState, event: CastEvent): CastState => {
  switch (event.type) {
    case 'availability':
      return {
        ...state,
        availability: { ...state.availability, [event.backend]: event.value },
      }
    case 'connecting':
      return {
        ...state,
        session: { backend: event.backend, status: 'connecting' },
      }
    case 'connected':
      return {
        ...state,
        session: {
          backend: event.backend,
          status: 'connected',
          device: event.device,
        },
      }
    case 'disconnected':
      return { ...state, session: undefined }
    case 'playback-failed': {
      const { session } = state
      if (!session || Boolean(session.hasError) === event.value) return state
      return { ...state, session: { ...session, hasError: event.value } }
    }
    case 'reset':
      return state.session ? state : INITIAL_CAST_STATE
  }
}

/** Backends a button press can use, most preferred first. */
export const listBackends = (state: CastState): CastBackendId[] =>
  PRIORITY.filter((backend) => canUse(state, backend))

/** Backend a button press should use first, `undefined` when none can. */
export const pickBackend = (state: CastState): CastBackendId | undefined =>
  listBackends(state)[0]

/** Phase the button renders. */
export const getCastPhase = (state: CastState): CastPhase => {
  if (state.session) return state.session.status
  return pickBackend(state) ? 'available' : 'unavailable'
}

/** `true` while a TV is playing the media. */
export const isCasting = (state: CastState): boolean =>
  state.session?.status === 'connected'

/** Product-language label of the session, `undefined` without one. */
export const castLabel = (state: CastState): string | undefined => {
  const { session } = state
  if (!session) return undefined
  const device = session.device ?? clientText('your TV')
  if (session.hasError) return clientText('The TV could not play this video')
  return session.status === 'connected'
    ? clientText('Playing on {device}', { device })
    : clientText('Connecting to {device}…', { device })
}
