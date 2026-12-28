/**
 * Going from one room to another: the question and what follows from it.
 *
 * @module domains/party/session/switch-room
 * @remarks
 * Asked before anything is touched, but acted on only once the new room let
 * them in: a wrong password must not cost them the room they had.
 */
import type { PartyAnswer } from './api'
import { askToDepart } from './ask-leave'
import { closeRoom } from './manage'
import { partySessionStore } from './store'

/** `none`: there was no room to leave. */
export type Departure = 'none' | 'leave' | 'close'

export type JoinAnswer = PartyAnswer & {
  /** The room they chose to stay in. */
  stayedIn?: string
}

/** @returns `null` when they would rather stay where they are */
export const askToSwitch = async (): Promise<Departure | null> =>
  partySessionStore.getState().code ? askToDepart() : 'none'

/** @returns `false` when the room they chose to close stayed open */
export const settleDeparture = async (departure: Departure): Promise<boolean> =>
  departure !== 'close' || !partySessionStore.getState().code || closeRoom()

/** The answer of a join that did not happen. */
export const stayPut = (): JoinAnswer => ({
  isOk: false,
  status: 0,
  data: null,
  stayedIn: partySessionStore.getState().code ?? undefined,
})
