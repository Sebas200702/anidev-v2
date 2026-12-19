/**
 * Per-account namespaces for the progress this device keeps.
 *
 * @module domains/player/utils/storage-scope/util
 * @remarks
 * Two accounts can share one browser, so every device-local watch/read
 * history lives under `<base>:user:<userId>` (signed in) or `<base>:guest`
 * (signed out). The namespace is resolved at call time from the cached client
 * shell, so switching account never reads the previous account's data.
 * Data written before namespacing has no known owner: it is moved once into
 * the guest namespace, and guest data is never sent to any account.
 */
import { LOCAL_PROGRESS_KEY } from '@player/constants'
import {
  PROGRESS_META_PREFIX,
  PROGRESS_STORAGE_PREFIX,
} from '@player/engines/manga/constants'
import { readCachedShell } from '@utils/client-session'
import { isRealUser } from '@utils/client-session/real-user'

const USER_SCOPE = 'user'
const GUEST_SCOPE = 'guest'

/** Storage key of `base` for an account (`null` is the guest namespace). */
export const scopedStorageKey = (
  base: string,
  userId: string | null
): string =>
  userId ? `${base}:${USER_SCOPE}:${userId}` : `${base}:${GUEST_SCOPE}`

/**
 * Id of the account on this device right now, or `null` for a guest. An
 * anonymous session is still a guest here: its device-local data stays under
 * `:guest` (the server copy is a separate upload), so nothing is orphaned
 * when the person later signs up.
 */
export const currentUserId = (): string | null => {
  try {
    const user = readCachedShell()?.user
    return user && isRealUser(user) ? user.id : null
  } catch {
    return null
  }
}

/** Storage key of `base` for the account on this device right now. */
export const currentScopedKey = (base: string): string =>
  scopedStorageKey(base, currentUserId())

/** Prefix (with trailing `:`) of the per-chapter keys of one account. */
export const scopedKeyPrefix = (
  base: string,
  userId: string | null = currentUserId()
): string => `${scopedStorageKey(base, userId)}:`

/** `true` for a per-chapter key written before namespacing existed. */
export const isLegacyKey = (key: string, base: string): boolean =>
  key.startsWith(`${base}:`) &&
  !key.startsWith(`${base}:${USER_SCOPE}:`) &&
  !key.startsWith(`${base}:${GUEST_SCOPE}:`)

type ProgressMap = Record<string, { updatedAt?: unknown } | undefined>

const parseMap = (raw: string | null): ProgressMap => {
  try {
    const parsed: unknown = JSON.parse(raw ?? '{}')
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as ProgressMap)
      : {}
  } catch {
    return {}
  }
}

const updatedAtOf = (entry: ProgressMap[string]): number =>
  typeof entry?.updatedAt === 'number' ? entry.updatedAt : 0

const moveEpisodes = (storage: Storage): void => {
  const legacy = storage.getItem(LOCAL_PROGRESS_KEY)
  if (legacy === null) return
  const guestKey = scopedStorageKey(LOCAL_PROGRESS_KEY, null)
  const merged = parseMap(storage.getItem(guestKey))
  for (const [key, entry] of Object.entries(parseMap(legacy))) {
    if (!merged[key] || updatedAtOf(entry) > updatedAtOf(merged[key])) {
      merged[key] = entry
    }
  }
  storage.setItem(guestKey, JSON.stringify(merged))
  storage.removeItem(LOCAL_PROGRESS_KEY)
}

const moveChapters = (storage: Storage, base: string): void => {
  const guestPrefix = scopedKeyPrefix(base, null)
  for (const key of Object.keys(storage).filter((k) => isLegacyKey(k, base))) {
    const target = `${guestPrefix}${key.slice(base.length + 1)}`
    const value = storage.getItem(key)
    if (value !== null && storage.getItem(target) === null) {
      storage.setItem(target, value)
    }
    storage.removeItem(key)
  }
}

const migrated = new WeakSet<object>()

/**
 * Moves the legacy unscoped progress into the guest namespace. Idempotent:
 * runs once per storage and leaves nothing unscoped behind, so a second run
 * finds nothing to move. Failures are ignored (blocked storage).
 */
export const migrateLegacyProgress = (
  storage: Storage | undefined = globalThis.localStorage
): void => {
  if (!storage || migrated.has(storage)) return
  migrated.add(storage)
  try {
    moveEpisodes(storage)
    moveChapters(storage, PROGRESS_STORAGE_PREFIX)
    moveChapters(storage, PROGRESS_META_PREFIX)
  } catch {
    // Without storage there is nothing to move.
  }
}
