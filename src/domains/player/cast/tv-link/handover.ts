/**
 * Lets the TV go on without this page, and catches up when it did.
 *
 * @module domains/player/cast/tv-link/handover
 * @remarks
 * A locked phone keeps its session but stops answering, so the TV may have
 * moved on by the time this page runs again. The page then jumps to what the
 * TV plays, and the load that jump brings is taken as done: sending it would
 * start the episode over.
 */
import type { SenderDraft } from '@player/cast/protocol'
import type { TvLinkDeps } from './types'

export const createHandover = (
  send: (draft: SenderDraft) => Promise<boolean>,
  deps: TvLinkDeps
) => {
  let sent = ''
  /** Item of the last load the TV was given, or already had. */
  let given: string | undefined
  /** Item the TV opened by itself and this page is still opening. */
  let taken: string | undefined
  const sendQueue = () => {
    const queue = deps.queue()
    const key = JSON.stringify(queue)
    if (!queue || key === sent) return
    sent = key
    void send({ type: 'queue', queue })
  }
  return {
    sendQueue,
    /** Before every load: the TV takes what it lists first as playing. */
    feed() {
      given = deps.playingUid()
      taken = undefined
      sent = ''
      sendQueue()
    },
    moved(uid: string) {
      if (uid === given) return
      taken = uid
      if (uid !== deps.playingUid()) deps.jumpTo(uid)
    },
    /** The load being sent is of what the TV already plays. */
    isTaken: () => taken !== undefined && taken === deps.playingUid(),
  }
}
