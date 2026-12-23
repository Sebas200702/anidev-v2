/**
 * What this device just put on, so one press never counts twice: many buttons
 * both play something and open its page.
 *
 * @module domains/party/session/recent
 */
const RECENT_MS = 3000

let last: { resourceId: string; until: number } | undefined

export const markSent = (resourceId: string): void => {
  last = { resourceId, until: Date.now() + RECENT_MS }
}

export const wasJustSent = (resourceId: string): boolean =>
  last?.resourceId === resourceId && Date.now() < last.until
