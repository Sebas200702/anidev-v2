/**
 * Remembers, for this tab, the room to go back to after a reload.
 *
 * @module domains/party/session/memory
 */
const KEY = 'aniparty:room'

export const rememberRoom = (code: string): void => {
  try {
    sessionStorage.setItem(KEY, code)
  } catch {
    // Storage off: a reload simply leaves the room.
  }
}

export const forgetRoom = (): void => {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Nothing was remembered.
  }
}

export const readRememberedRoom = (): string | null => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    return null
  }
}
