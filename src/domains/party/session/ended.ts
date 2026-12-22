/**
 * Tells the room that what was playing reached its end.
 *
 * @module domains/party/session/ended
 * @remarks
 * Every device reports it and the first one counts. Those who may skip go
 * first: the server believes them even when it does not know the length.
 */
import { sendCommand } from './commands'
import { can } from './selectors'
import { partySessionStore } from './store'

const PATIENCE_MS = 1500

export const reportEnded = (uid: string): void => {
  const state = partySessionStore.getState()
  if (state.items[uid]?.kind === 'manga') return
  const report = () => {
    const { playback, code } = partySessionStore.getState()
    if (code && playback?.uid === uid)
      void sendCommand({ type: 'next', payload: { endedUid: uid } })
  }
  if (can(state, 'skip')) report()
  else setTimeout(report, PATIENCE_MS)
}
