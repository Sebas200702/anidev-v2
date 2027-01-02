/**
 * Takes back the Cast session of a page that was reloaded or left.
 *
 * @module domains/player/cast/backends/google-resume
 * @remarks
 * The SDK joins the running session by itself, but only once it is loaded,
 * and it is loaded on demand. A note in storage says a session was open, so
 * other visitors never load the SDK.
 */
import type { ReceiverMedia } from '@player/cast/types'
import { toSdkMetadata } from './google-metadata'
import type { CastGlobals, CastSessionLike } from './sdk-types'

/** Whether this browser left a session open. */
export interface CastMemory {
  isSet(): boolean
  set(): void
  clear(): void
}

const KEY = 'anidev:casting'
/** How long the SDK may take to join. */
const JOIN_MS = 5000
const STEP_MS = 100

const attempt = <T>(read: () => T, fallback: T): T => {
  try {
    return read()
  } catch {
    return fallback
  }
}

/** Kept in `localStorage`, which may be blocked. */
export const browserCastMemory: CastMemory = {
  isSet: () => attempt(() => localStorage.getItem(KEY) === '1', false),
  set: () => attempt(() => localStorage.setItem(KEY, '1'), undefined),
  clear: () => attempt(() => localStorage.removeItem(KEY), undefined),
}

/** The session the SDK joins, or `null` when it finds none in time. */
export const joinedSession = async (
  find: () => CastSessionLike | null
): Promise<CastSessionLike | null> => {
  for (let waited = 0; waited < JOIN_MS; waited += STEP_MS) {
    const session = find()
    if (session?.getMediaSession()) return session
    await new Promise((resolve) => setTimeout(resolve, STEP_MS))
  }
  return null
}

const FIELDS = ['title', 'seriesTitle', 'episode'] as const

/**
 * `true` when the TV plays what this page shows. Source and quality may differ:
 * what identifies it is the metadata, not the URL.
 */
export const isSameMedia = (
  globals: CastGlobals,
  session: CastSessionLike,
  media: ReceiverMedia
): boolean => {
  const playing = session.getMediaSession()?.media?.metadata
  const shown = toSdkMetadata(globals, media) as unknown as Record<
    string,
    unknown
  >
  return !!playing && FIELDS.every((field) => playing[field] === shown[field])
}
