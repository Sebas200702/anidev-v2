/**
 * When the room moves on, whoever was watching on that item's own page goes
 * to the room, instead of staying on a page about what is over.
 *
 * @module domains/party/session/follow-page
 */
import { parseDockItem } from '@player/utils/dock-item'
import type { PartySessionState } from './types'

const currentOf = (state: PartySessionState) =>
  state.items[state.playback?.uid ?? '']?.resourceId

/** Whether `shown`, the page's item, is what the room was on until now. */
export const isLeftBehind = (
  before: PartySessionState,
  after: PartySessionState,
  shown: string | undefined
): boolean => {
  const next = currentOf(after)
  return (
    shown !== undefined &&
    next !== undefined &&
    shown !== next &&
    shown === currentOf(before)
  )
}

const readShown = () =>
  parseDockItem(
    document.querySelector<HTMLElement>('[data-player-dock]')?.dataset.item
  )?.resourceId

export const followRoom = (
  before: PartySessionState,
  after: PartySessionState
): void => {
  if (before.playback?.uid === after.playback?.uid) return
  if (!isLeftBehind(before, after, readShown())) return
  void import('@player/components/MediaShell/browser').then(({ navigateTo }) =>
    navigateTo(`/party/${after.code}`)
  )
}
