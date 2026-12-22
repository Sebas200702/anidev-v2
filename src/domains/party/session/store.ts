/**
 * State of the room this tab is in, if any.
 *
 * @module domains/party/session/store
 */
import { DEFAULT_ROLE_PERMISSIONS } from '@party/constants'
import { createStore } from 'zustand/vanilla'
import type { PartySessionState } from './types'

/** No room. */
export const NO_SESSION: PartySessionState = {
  code: null,
  userId: null,
  name: '',
  rolePermissions: DEFAULT_ROLE_PERMISSIONS,
  chatMode: 'everyone',
  messages: [],
  unread: 0,
  isChatOpen: false,
  members: [],
  items: {},
  order: [],
  playback: null,
  revision: 0,
  connection: 'off',
  isCatchingUp: false,
  isHeld: false,
  isAway: false,
  notices: [],
  asks: [],
  asked: [],
  denied: null,
  isReady: false,
  isNewHost: false,
  moments: [],
  ending: null,
}

export const partySessionStore = createStore<PartySessionState>()(
  () => NO_SESSION
)
