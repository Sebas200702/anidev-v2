import { NO_SESSION, partySessionStore } from '@party/session/store'
import type { PartyMember, PartySessionState } from '@party/session/types'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'

let root: Root | undefined
let host: HTMLElement | undefined

/** Renders `node` in the document and returns its container. */
export const mount = async (node: ReactNode): Promise<HTMLElement> => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root?.render(node))
  return host
}

/** Renders `node` again into what `mount` created. */
export const rerender = (node: ReactNode) => act(async () => root?.render(node))

/** Removes what `mount` rendered and clears the room state. */
export const unmountAll = async () => {
  await act(async () => root?.unmount())
  host?.remove()
  root = undefined
  host = undefined
  partySessionStore.setState(NO_SESSION, true)
}

export const press = (element: Element | null | undefined) =>
  act(async () => (element as HTMLElement).click())

/** Moves fake timers forward inside `act`. */
export const advance = async (ms: number) => {
  const { vi } = await import('vitest')
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

export const makeMember = (over: Partial<PartyMember> = {}): PartyMember => ({
  userId: 'u1',
  name: 'Mika',
  avatar: null,
  role: 'listener',
  overrides: {},
  canChat: null,
  joinedAt: '2026-01-01T10:00:00.000Z',
  ...over,
})

export const setRoom = (state: Partial<PartySessionState>) =>
  partySessionStore.setState(state)

/**
 * Factory for `vi.mock('@party/session', ...)`: the real store, hook and
 * selectors, with every action a spy (the barrel drags in the player).
 */
export const sessionMock = async () => {
  const selectors = await import('@party/session/selectors')
  const hooks = await import('@party/session/hooks')
  const { vi } = await import('vitest')
  const actions = Object.fromEntries(
    [
      'applyListenerPreset',
      'changeMemberRole',
      'closeForEveryone',
      'handOverRoom',
      'resetPermissions',
      'takeOutMember',
      'setChatMode',
      'setMemberChat',
      'setRoleLevels',
      'sayInRoom',
      'setChatOpen',
    ].map((name) => [name, vi.fn()])
  )
  return {
    ...selectors,
    usePartySession: hooks.usePartySession,
    partySessionStore,
    NO_SESSION,
    ...actions,
  }
}
