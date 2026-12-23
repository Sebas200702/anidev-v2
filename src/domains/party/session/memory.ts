/**
 * Remembers, for this tab, the room to go back to after a reload, and the page
 * someone opened by its address while in it.
 *
 * @module domains/party/session/memory
 * @remarks
 * `RoomRedirect` reads and writes the same keys before the page is painted.
 */
export const ROOM_KEY = 'aniparty:room'
export const OPENED_KEY = 'aniparty:opened'

const read = (key: string): string | null => {
  try {
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}

const forget = (key: string): void => {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // Nothing was remembered.
  }
}

export const rememberRoom = (code: string): void => {
  try {
    sessionStorage.setItem(ROOM_KEY, code)
  } catch {
    // Storage off: a reload simply leaves the room.
  }
}

export const forgetRoom = (): void => forget(ROOM_KEY)

export const readRememberedRoom = (): string | null => read(ROOM_KEY)

/** The playback page this tab was on its way to; answered once. */
export const takeOpenedPage = (): string | null => {
  const path = read(OPENED_KEY)
  forget(OPENED_KEY)
  return path
}
