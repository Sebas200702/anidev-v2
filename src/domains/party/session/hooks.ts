/**
 * React hooks over the room state.
 *
 * @module domains/party/session/hooks
 */
import type { PartyPermission } from '@party/types'
import { useStore } from 'zustand'
import { can } from './selectors'
import { partySessionStore } from './store'
import type { PartySessionState } from './types'

export const usePartySession = <T>(
  select: (state: PartySessionState) => T
): T => useStore(partySessionStore, select)

/** Whether this person may do `permission` in the room. */
export const useCan = (permission: PartyPermission): boolean =>
  usePartySession((state) => can(state, permission))
