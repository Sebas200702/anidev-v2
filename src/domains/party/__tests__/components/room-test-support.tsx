/**
 * Shared helpers for the room component tests.
 *
 * @module domains/party/__tests__/components/room-test-support
 */
import { mount } from '@player/__tests__/helpers/mount'
import { partySessionStore, NO_SESSION } from '@party/session/store'
import type { PartySessionState } from '@party/session/types'
import { act, type ReactElement } from 'react'
import { createRoom } from '@party/__tests__/session/support'

export {
  createItem,
  createMember,
  createRoom,
} from '@party/__tests__/session/support'

/** Replaces the room state (a fresh empty room by default). */
export const setRoom = (change: Partial<PartySessionState> = {}) =>
  act(() => {
    partySessionStore.setState({ ...NO_SESSION, ...change }, true)
  })

/** Sets a full, live room with the usual cast. */
export const setLiveRoom = (change: Partial<PartySessionState> = {}) =>
  setRoom({ ...createRoom(), connection: 'live', ...change })

export const render = (element: ReactElement) => mount(element).host

export const textOf = (host: HTMLElement) => host.textContent ?? ''
