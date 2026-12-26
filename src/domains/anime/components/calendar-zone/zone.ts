/**
 * The viewer's time zone: the device's, or the one picked on the calendar.
 *
 * @module domains/anime/components/calendar-zone/zone
 */

const STORAGE_KEY = 'anidev:calendar:zone'

export const deviceZone = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone

const isZone = (zone: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** @returns The picked zone while it is valid, else the device's */
export const viewerZone = (): string => {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored && isZone(stored) ? stored : deviceZone()
}

/** An empty value goes back to the device zone. */
export const saveZone = (zone: string): void => {
  if (zone && zone !== deviceZone()) localStorage.setItem(STORAGE_KEY, zone)
  else localStorage.removeItem(STORAGE_KEY)
}
