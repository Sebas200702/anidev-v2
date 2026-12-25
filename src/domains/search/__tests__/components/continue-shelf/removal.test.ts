// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'
import type { ToastInput } from '@components/toaster'

vi.mock('@config/env')
const ui = vi.hoisted(() => ({
  confirm: vi.fn(),
  toasts: [] as unknown[],
  user: null as string | null,
}))
vi.mock('@components/confirm', () => ({ confirmAction: ui.confirm }))
vi.mock('@components/toaster', () => ({
  toast: (input: unknown) => ui.toasts.push(input),
}))
vi.mock('@utils/client-session', () => {
  const shell = () => (ui.user ? { user: { id: ui.user } } : null)
  return {
    loadClientShell: () => Promise.resolve(shell()),
    readCachedShell: shell,
  }
})

import {
  fetchAccount,
  resetAccountCache,
} from '@search/components/continue-shelf/account'
import { hydrateContinue } from '@search/components/continue-shelf/script'
import { SYNC_MODE_KEY } from '@settings/constants'
import { anime, SECTION_HTML } from './support'

const OLD = '2026-01-01T00:00:00.000Z'
let storage: Storage
let user = 0

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

/** An account that keeps its removals; calls can be made to fail or wait. */
const account = (items = [anime(1), anime(2), anime(3)]) => {
  const dismissed = new Map<number, string>()
  const state = {
    dismissed,
    fail: new Set<string>(),
    gate: null as Promise<void> | null,
    calls: [] as string[],
  }
  const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    if (method === 'GET') {
      return json({
        data: items.filter(({ animeId }) => !dismissed.has(animeId)),
        meta: {
          dismissed: [...dismissed].map(([id, at]) => ({
            kind: 'anime',
            id,
            at,
          })),
        },
      })
    }
    state.calls.push(`${method} ${url}`)
    if (method === 'DELETE') await state.gate
    if (state.fail.has(method)) return json({}, 500)
    const query = new URL(url, 'http://t').searchParams
    const id = Number(query.get('id'))
    const previousAt = dismissed.get(id) ?? null
    const at = method === 'DELETE' ? new Date().toISOString() : query.get('at')
    if (at) dismissed.set(id, at)
    else dismissed.delete(id)
    return json({ data: { removed: true, previousAt } })
  })
  return Object.assign(state, { fetchImpl })
}

const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error('expected value to be present')
  return value
}
const root = () =>
  must(document.querySelector<HTMLElement>('[data-home-section="continue"]'))
const titles = () =>
  [...root().querySelectorAll('[data-continue-title]')].map(
    (node) => node.textContent
  )
const card = (title: string) =>
  must(
    [...root().querySelectorAll<HTMLElement>('[data-continue-card]')].find(
      (node) => node.textContent?.includes(title)
    )
  )
const press = async (title: string) => {
  const before = ui.toasts.length
  card(title).querySelector<HTMLElement>('[data-continue-dismiss]')?.click()
  await vi.waitFor(() => expect(ui.toasts.length).toBeGreaterThan(before))
}
const last = () => ui.toasts.at(-1) as ToastInput
const act = () => must(last().action).run()
const record = (): Record<string, number> => {
  const scope = ui.user ? `user:${ui.user}` : 'guest'
  return JSON.parse(
    storage.getItem(`anidev:continue:dismissed:${scope}`) ?? '{}'
  )
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

const signIn = async (server = account()) => {
  // A new user per test: nothing queued by another test is waited on.
  user += 1
  ui.user = `u${user}`
  await hydrateContinue(server.fetchImpl)
  return server
}
const writeGuest = () =>
  storage.setItem(
    'anidev:player:progress:guest',
    JSON.stringify({
      '1:3': { seconds: 3, duration: 10, updatedAt: Date.now() - 1000 },
    })
  )
const guestServer = () =>
  vi.fn((url: string, _init?: RequestInit) =>
    url.includes('/episodes')
      ? json({ data: [] })
      : json({ data: { title: 'Local', imageUrl: '/p' } })
  )

beforeEach(() => {
  storage = installEnumerableStorage()
  ui.user = null
  ui.toasts.length = 0
  ui.confirm.mockReset().mockResolvedValue('confirm')
  resetAccountCache()
  document.body.innerHTML = SECTION_HTML
})
afterEach(() => vi.unstubAllGlobals())

describe('asking first', () => {
  it('asks with the X as anchor and keeps the card on cancel', async () => {
    const server = await signIn()
    ui.confirm.mockResolvedValue(null)
    const button = card('Anime 2').querySelector<HTMLElement>(
      '[data-continue-dismiss]'
    )
    button?.click()
    await settle()
    expect(ui.confirm).toHaveBeenCalledWith({
      anchor: button,
      title: 'Remove Anime 2 from the list?',
      body: 'Your place is kept. The title comes back when you watch more of it.',
      cancelLabel: 'Keep it',
      confirmLabel: 'Remove',
      tone: 'default',
    })
    expect(titles()).toHaveLength(3)
    expect(ui.toasts).toEqual([])
    expect(server.calls).toEqual([])
  })

  it('removes at once on confirm and offers Undo with the artwork', async () => {
    const server = await signIn()
    let open = () => {}
    server.gate = new Promise<void>((resolve) => {
      open = resolve
    })
    await press('Anime 2')
    expect(titles()).toEqual(['Anime 1', 'Anime 3'])
    expect(last()).toMatchObject({
      kind: 'removed',
      title: 'Anime 2 removed from the list',
      detail: 'Your place is kept',
      image: '/thumb/2',
      action: { label: 'Undo' },
    })
    open()
    await settle()
  })
})

describe('undo', () => {
  it('puts the same card back in its place, on device and account', async () => {
    const server = await signIn()
    const node = card('Anime 2')
    await press('Anime 2')
    await settle()
    act()
    expect(titles()).toEqual(['Anime 1', 'Anime 2', 'Anime 3'])
    expect(card('Anime 2')).toBe(node)
    expect(document.activeElement).toBe(
      node.querySelector('[data-continue-link]')
    )
    await vi.waitFor(() => expect(server.dismissed.size).toBe(0))
    expect(server.calls.at(-1)).toBe('PUT /api/user/continue?kind=anime&id=2')
    expect(record()).toEqual({})
  })

  it('keeps the order when two removals are undone in any order', async () => {
    await signIn()
    await press('Anime 3')
    const third = last()
    await press('Anime 2')
    const second = last()
    third.action?.run()
    second.action?.run()
    expect(titles()).toEqual(['Anime 1', 'Anime 2', 'Anime 3'])
  })

  it('shows a hidden rail and section again', async () => {
    await signIn(account([anime(1)]))
    await press('Anime 1')
    expect(root().hidden).toBe(true)
    act()
    expect(root().hidden).toBe(false)
    expect(
      must(root().querySelector<HTMLElement>('[data-continue-rail="all"]'))
        .hidden
    ).toBe(false)
  })

  it('keeps the older removal of the title, on device and account', async () => {
    const server = account()
    server.dismissed.set(2, OLD)
    // The item is listed because its progress is newer than that removal.
    server.fetchImpl.mockImplementationOnce(() =>
      json({ data: [anime(2)], meta: { dismissed: [] } })
    )
    user += 1
    storage.setItem(
      `anidev:continue:dismissed:user:u${user}`,
      JSON.stringify({ 'anime:2': Date.parse(OLD) })
    )
    ui.user = `u${user}`
    await hydrateContinue(server.fetchImpl)
    await press('Anime 2')
    await settle()
    act()
    await vi.waitFor(() => expect(server.dismissed.get(2)).toBe(OLD))
    expect(record()).toEqual({ 'anime:2': Date.parse(OLD) })
  })

  it('ignores a previous date left by a removal that seemed to fail', async () => {
    const server = await signIn()
    server.dismissed.set(2, new Date().toISOString())
    await press('Anime 2')
    await settle()
    act()
    await vi.waitFor(() => expect(server.dismissed.has(2)).toBe(false))
  })

  it('ends restored when pressed while the DELETE is in flight', async () => {
    const server = await signIn()
    let open = () => {}
    server.gate = new Promise<void>((resolve) => {
      open = resolve
    })
    await press('Anime 2')
    act()
    await settle()
    expect(server.calls).toEqual(['DELETE /api/user/continue?kind=anime&id=2'])
    open()
    await vi.waitFor(() => expect(server.calls).toHaveLength(2))
    await settle()
    expect(server.dismissed.size).toBe(0)
    expect(record()).toEqual({})
    expect(titles()).toHaveLength(3)
  })

  it('shows the title in the section now on the page', async () => {
    const server = await signIn()
    await press('Anime 2')
    await settle()
    // A view transition: a new, empty section that hydrates without it.
    document.body.innerHTML = SECTION_HTML
    await hydrateContinue(server.fetchImpl)
    expect(titles()).toEqual(['Anime 1', 'Anime 3'])
    act()
    await vi.waitFor(() => expect(titles()).toHaveLength(3))
  })

  it('does not let the 60 s cache bring back the removal or undo', async () => {
    const server = await signIn()
    await press('Anime 2')
    await settle()
    await hydrateContinue(server.fetchImpl)
    expect(titles()).toEqual(['Anime 1', 'Anime 3'])
    act()
    await settle()
    await hydrateContinue(server.fetchImpl)
    expect(titles()).toHaveLength(3)
  })

  it('takes out and puts back every card of the title', async () => {
    await signIn()
    const second = root().cloneNode(true) as HTMLElement
    document.body.append(second)
    await press('Anime 2')
    expect(document.body.textContent).not.toContain('Anime 2')
    act()
    expect(
      [...document.querySelectorAll('[data-continue-title]')].filter(
        (node) => node.textContent === 'Anime 2'
      )
    ).toHaveLength(2)
  })
})

describe('failures', () => {
  it('rolls back and offers Retry when the removal fails', async () => {
    const server = await signIn()
    server.fail.add('DELETE')
    await press('Anime 2')
    await vi.waitFor(() => expect(last().kind).toBe('error'))
    expect(last()).toMatchObject({
      title: 'Could not remove Anime 2',
      action: { label: 'Retry' },
    })
    expect(titles()).toEqual(['Anime 1', 'Anime 2', 'Anime 3'])
    expect(record()).toEqual({})
    server.fail.clear()
    act()
    expect(titles()).toEqual(['Anime 1', 'Anime 3'])
    await vi.waitFor(() => expect(server.dismissed.has(2)).toBe(true))
  })

  it('takes a thrown fetch as a failure too', async () => {
    const server = await signIn()
    server.fetchImpl.mockImplementationOnce(() =>
      Promise.reject(new Error('offline'))
    )
    await press('Anime 2')
    await vi.waitFor(() => expect(last().kind).toBe('error'))
  })

  it('keeps the title removed and offers Retry when undo fails', async () => {
    const server = await signIn()
    await press('Anime 2')
    await settle()
    server.fail.add('PUT')
    act()
    await vi.waitFor(() => expect(last().kind).toBe('error'))
    expect(last()).toMatchObject({
      title: 'Could not restore Anime 2',
      action: { label: 'Retry' },
    })
    expect(titles()).toEqual(['Anime 1', 'Anime 3'])
    expect(Object.keys(record())).toEqual(['anime:2'])
    server.fail.clear()
    act()
    await vi.waitFor(() => expect(server.dismissed.size).toBe(0))
    expect(titles()).toHaveLength(3)
  })
})

describe('device only', () => {
  it('asks nothing of the account for a guest', async () => {
    writeGuest()
    const fetchImpl = guestServer()
    await hydrateContinue(fetchImpl)
    await press('Local')
    expect(root().hidden).toBe(true)
    act()
    expect(titles()).toEqual(['Local'])
    expect(record()).toEqual({})
    expect(fetchImpl.mock.calls.some(([, init]) => init?.method)).toBe(false)
  })

  it('asks nothing of the account with sync off', async () => {
    ui.user = 'off'
    storage.setItem(SYNC_MODE_KEY, 'off')
    storage.setItem(
      'anidev:player:progress:user:off',
      JSON.stringify({ '1:3': { seconds: 3, duration: 10, updatedAt: 1 } })
    )
    const fetchImpl = guestServer()
    await hydrateContinue(fetchImpl)
    await press('Local')
    act()
    await settle()
    expect(fetchImpl.mock.calls.some(([, init]) => init?.method)).toBe(false)
    expect(titles()).toEqual(['Local'])
  })
})

describe('account cache', () => {
  it('does not keep an answer asked for before a write', async () => {
    let answer = (_: Response) => {}
    const slow = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve
        })
    )
    const first = fetchAccount(slow)
    resetAccountCache()
    answer(new Response(JSON.stringify({ data: [anime(1)] })))
    await first
    const fresh = vi.fn(() => json({ data: [] }))
    expect((await fetchAccount(fresh)).items).toEqual([])
  })
})
