/**
 * Goes back into the room after a page load.
 *
 * @module domains/party/session/return
 */
import { navigateTo } from '@player/components/MediaShell/browser'
import { forgetRoom, readRememberedRoom, takeOpenedPage } from './memory'
import { openPage } from './open-page'
import { joinParty } from './runtime'

/** Whether there is no room for this person any more, not just no network. */
const isGone = (status: number) => [401, 403, 404, 409].includes(status)

/** Rejoins the remembered room and puts on the page that was opened, if any. */
export const returnToRoom = async (): Promise<void> => {
  const code = readRememberedRoom()
  if (!code) return
  const opened = takeOpenedPage()
  const { isOk, status } = await joinParty(code)
  if (!isOk) {
    if (!isGone(status)) return
    forgetRoom()
    // The way to their page went through a room that is over.
    if (opened) await navigateTo(opened)
    return
  }
  if (opened) await openPage(code, opened)
  // The server saw a stranger and drew the door: they are inside now.
  if (document.querySelector('[data-room-door]'))
    await navigateTo(`/party/${code}`)
}
