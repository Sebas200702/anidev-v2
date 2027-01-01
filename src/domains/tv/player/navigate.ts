/**
 * Navigation from the TV player.
 *
 * @module domains/tv/player/navigate
 */
import { goBack } from '@tv/focus'

const go = async (href: string, history: 'push' | 'replace'): Promise<void> => {
  try {
    const { navigate } = await import('astro:transitions/client')
    await navigate(href, { history })
  } catch {
    globalThis.location.assign(href)
  }
}

/** Another episode takes the place of this one, so Back leaves the player. */
export const openEpisode = (href: string): void => void go(href, 'replace')

/** Goes to another page; Back returns to this one. */
export const openPlace = (href: string): void => void go(href, 'push')

/** Adds a history entry to this page, for a layer that Back can close. */
export const pushLayer = (hash: string): Promise<void> => go(hash, 'push')

/** Leaves the player for the page it was opened from. */
export const leavePlayer = (): void => {
  goBack((href) => go(href, 'replace'))
}
