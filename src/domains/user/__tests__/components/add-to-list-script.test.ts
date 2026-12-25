import { afterEach, describe, expect, it, vi } from 'vitest'

const ensureSession = vi.hoisted(() => vi.fn(async () => true))
vi.mock('@utils/ensure-session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/ensure-session')>()),
  ensureSession,
}))
const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)

import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { SUBMIT_LABELS } from '@user/components/add-to-list/constants'
import { initAddToList } from '@user/components/add-to-list/script'
import { clearCachedShell } from '@utils/client-session'
import { storeAnonymousShell } from '@utils/client-session/storage'
import { resetEnsureSession } from '@utils/ensure-session'

type Listener = (event?: unknown) => unknown

const createControl = () => {
  const listeners = new Map<string, Listener>()
  return {
    listeners,
    textContent: '',
    hidden: false,
    disabled: false,
    value: '',
    attributes: {} as Record<string, string>,
    focus: vi.fn(),
    // The submit label may live in a child; none here, so the button itself.
    querySelector: () => null,
    toggleAttribute: vi.fn(),
    setAttribute(name: string, value: string) {
      this.attributes[name] = value
    },
    addEventListener: (type: string, listener: Listener) =>
      void listeners.set(type, listener),
    removeEventListener: (type: string, listener: Listener) => {
      if (listeners.get(type) === listener) listeners.delete(type)
    },
  }
}

const createFormRoot = (dataset: Record<string, string>, omit?: string) => {
  const parts: Record<string, ReturnType<typeof createControl>> = {
    '[data-list-form]': createControl(),
    '[data-list-select]': createControl(),
    '[data-list-submit]': createControl(),
    '[data-list-remove]': createControl(),
  }
  const root = {
    dataset,
    attributes: {} as Record<string, string>,
    setAttribute(name: string, value: string) {
      this.attributes[name] = value
    },
    querySelector: (selector: string) =>
      selector === omit ? null : (parts[selector] ?? null),
  }
  return {
    root,
    form: parts['[data-list-form]'],
    select: parts['[data-list-select]'],
    submit: parts['[data-list-submit]'],
    remove: parts['[data-list-remove]'],
  }
}

const stubDocument = (roots: unknown[], activeElement: unknown = null) =>
  vi.stubGlobal('document', {
    activeElement,
    // What the shell cache touches when a session is recovered.
    getElementById: () => null,
    dispatchEvent: vi.fn(),
    documentElement: { dataset: {} },
    querySelectorAll: (selector: string) =>
      selector === '[data-add-to-list]' ? roots : [],
  })

const jsonResponse = (status: number, body: unknown) =>
  ({ status, json: async () => body }) as Response

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const disposers: (() => void)[] = []
const boot = () => {
  const dispose = initAddToList()
  disposers.push(dispose)
  return dispose
}

const authDataset = (hasEntry: string) => ({
  addToList: 'authenticated',
  malId: '21',
  hasEntry,
})

describe('initAddToList (authenticated form)', () => {
  it('waits for a choice when "New titles go to" is "Ask me"', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'anidev:settings'
          ? JSON.stringify({ lists: { defaultStatus: 'ask' } })
          : null,
      setItem: vi.fn(),
    })
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'plan_to_watch'
    stubDocument([ui.root])

    boot()
    expect(ui.select.value).toBe('')
    expect(ui.submit.disabled).toBe(true)
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    expect(fetchMock).not.toHaveBeenCalled()

    ui.select.value = 'watching'
    ui.select.listeners.get('change')?.()
    expect(ui.submit.disabled).toBe(false)
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).status).toBe('watching')
  })

  it('does not ask a title that is already in a list', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => JSON.stringify({ lists: { defaultStatus: 'ask' } }),
      setItem: vi.fn(),
    })
    const ui = createFormRoot(authDataset('true'))
    ui.select.value = 'dropped'
    stubDocument([ui.root])
    boot()
    expect(ui.select.value).toBe('dropped')
    expect(ui.submit.disabled).toBe(false)
  })

  it('PUTs the selected status and flips to the update state on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'watching'
    stubDocument([ui.root])
    const preventDefault = vi.fn()

    boot()
    ui.form.listeners.get('submit')?.({ preventDefault })

    expect(preventDefault).toHaveBeenCalled()
    expect(ui.submit.disabled).toBe(true)
    expect(ui.select.disabled).toBe(true)
    expect(ui.remove.disabled).toBe(true)
    expect(ui.root.attributes['aria-busy']).toBe('true')
    await flush()

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/user/lists')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body)).toEqual({ animeId: 21, status: 'watching' })
    expect(ui.submit.disabled).toBe(false)
    expect(ui.root.attributes['aria-busy']).toBe('false')
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'true' })
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.update)
    expect(ui.remove.hidden).toBe(false)
    expect(lastToast(m)).toMatchObject({
      kind: 'success',
      title: 'Moved to Watching',
      action: { label: 'Undo' },
    })
  })

  it('falls back to the default status for an unknown select value', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'hacked'
    stubDocument([ui.root])

    boot()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()

    expect(JSON.parse(fetchMock.mock.calls[0][1].body).status).toBe(
      'plan_to_watch'
    )
  })

  it('restores the previous state and shows the API error on failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse(400, { error: 'Bad status' }))
    )
    const ui = createFormRoot(authDataset('false'))
    stubDocument([ui.root])

    boot()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()

    expect(ui.root.dataset).toMatchObject({ hasEntry: 'false' })
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.add)
    expect(ui.remove.hidden).toBe(true)
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'Bad status',
    })
    expect(ui.submit.disabled).toBe(false)
  })

  it('announces an expired session on a 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, {})))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root])

    boot()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()

    expect(lastToast(m).title).toBe('Your session expired. Sign in again.')
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'true' })
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.update)
  })

  it('DELETEs with only the id and hands focus to submit when removing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root], ui.remove)

    boot()
    ui.remove.listeners.get('click')?.()
    await flush()
    expect(ui.submit.focus).toHaveBeenCalledOnce()
    expect(m.confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        anchor: ui.remove,
        title: 'Remove from your list?',
        tone: 'default',
      })
    )

    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('DELETE')
    expect(JSON.parse(init.body)).toEqual({ animeId: 21 })
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'false' })
    expect(ui.remove.hidden).toBe(true)
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.add)
    expect(lastToast(m)).toMatchObject({
      kind: 'removed',
      title: 'Removed from your list',
    })
  })

  it('keeps focus untouched when remove is not the focused control', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, {})))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root], null)

    boot()
    ui.remove.listeners.get('click')?.()
    await flush()

    expect(ui.submit.focus).not.toHaveBeenCalled()
  })

  it('reports a generic failure when the request rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root])

    boot()
    ui.remove.listeners.get('click')?.()
    await flush()

    expect(lastToast(m).title).toBe('Could not update your list. Try again.')
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'true' })
    expect(ui.remove.hidden).toBe(false)
  })

  it.each([
    ['form', '[data-list-form]'],
    ['select', '[data-list-select]'],
    ['submit', '[data-list-submit]'],
    ['remove', '[data-list-remove]'],
  ])('binds nothing when the %s element is missing', (_name, selector) => {
    const ui = createFormRoot(authDataset('false'), selector)
    stubDocument([ui.root])

    const dispose = boot()

    expect(ui.form.listeners.size).toBe(0)
    expect(ui.remove.listeners.size).toBe(0)
    expect(() => dispose()).not.toThrow()
  })

  it('binds nothing when the mal id is not an integer', () => {
    const ui = createFormRoot({ addToList: 'authenticated', malId: 'abc' })
    stubDocument([ui.root])

    boot()

    expect(ui.form.listeners.size).toBe(0)
  })

  it('removes the listeners when the disposer runs', () => {
    const ui = createFormRoot(authDataset('false'))
    stubDocument([ui.root])

    const dispose = boot()
    expect(ui.form.listeners.size).toBe(1)
    expect(ui.remove.listeners.size).toBe(1)
    dispose()

    expect(ui.form.listeners.size).toBe(0)
    expect(ui.remove.listeners.size).toBe(0)
  })
})

describe('initAddToList undo', () => {
  const entry = {
    animeId: 21,
    status: 'dropped',
    isFavorite: true,
    score: 8,
    episodesWatched: 5,
    addedAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-02-03T00:00:00.000Z',
  }
  const bodies = (fetchMock: ReturnType<typeof vi.fn>) =>
    fetchMock.mock.calls.map(([, init]) => [init.method, JSON.parse(init.body)])
  const start = (status: string, hasEntry: string, ...replies: unknown[]) => {
    const fetchMock = vi.fn()
    for (const reply of replies) fetchMock.mockResolvedValueOnce(reply)
    fetchMock.mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset(hasEntry))
    ui.select.value = status
    stubDocument([ui.root])
    boot()
    return { ui, fetchMock }
  }
  const save = async (ui: ReturnType<typeof createFormRoot>, next: string) => {
    ui.select.value = next
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()
  }
  const undo = async () => {
    await lastToast(m).action?.run()
    await flush()
  }

  it('goes back to the earlier status', async () => {
    const { ui, fetchMock } = start('watching', 'true')
    await save(ui, 'completed')
    expect(lastToast(m).title).toBe('Moved to Completed')
    await undo()
    expect(bodies(fetchMock)[1]).toEqual([
      'PUT',
      { animeId: 21, status: 'watching' },
    ])
    expect(ui.select.value).toBe('watching')
  })

  it('takes a new title off the list again', async () => {
    const { ui, fetchMock } = start('plan_to_watch', 'false')
    await save(ui, 'watching')
    await undo()
    expect(bodies(fetchMock)[1]).toEqual(['DELETE', { animeId: 21 }])
    expect(ui.root.dataset.hasEntry).toBe('false')
    expect(ui.remove.hidden).toBe(true)
  })

  it('restores all of what a removal erased', async () => {
    const { ui, fetchMock } = start(
      'dropped',
      'true',
      jsonResponse(200, { data: { removed: true, entry } })
    )
    ui.remove.listeners.get('click')?.()
    await flush()
    await undo()
    expect(bodies(fetchMock)[1]).toEqual(['PUT', entry])
    expect(ui.root.dataset.hasEntry).toBe('true')
    expect(ui.select.value).toBe('dropped')
  })

  it('removes nothing when the question is cancelled', async () => {
    m.confirmAction.mockResolvedValueOnce(null)
    const { ui, fetchMock } = start('dropped', 'true')
    ui.remove.listeners.get('click')?.()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(ui.root.dataset.hasEntry).toBe('true')
  })

  it('says when the undo fails and keeps the title removed', async () => {
    const { ui } = start(
      'dropped',
      'true',
      jsonResponse(200, { data: { removed: true, entry } }),
      jsonResponse(500, {})
    )
    ui.remove.listeners.get('click')?.()
    await flush()
    await undo()
    expect(ui.root.dataset.hasEntry).toBe('false')
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      action: { label: 'Retry' },
    })
  })
})

describe('initAddToList lazy session', () => {
  it('creates the guest session before the first PUT', async () => {
    const order: string[] = []
    ensureSession.mockImplementationOnce(async () => {
      order.push('ensure')
      return true
    })
    const fetchMock = vi.fn(async () => {
      order.push('put')
      return jsonResponse(200, {})
    })
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'watching'
    stubDocument([ui.root])
    boot()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()
    expect(order).toEqual(['ensure', 'put'])
  })

  it('restores the form and says it failed when no session could be created', async () => {
    ensureSession.mockResolvedValueOnce(false)
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'watching'
    stubDocument([ui.root])
    boot()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(lastToast(m).title).toBe('Could not update your list. Try again.')
    expect(ui.root.dataset.hasEntry).toBe('false')
    expect(ui.submit.disabled).toBe(false)
  })
})

describe('initAddToList (session recovery on a 401)', () => {
  const stubStorage = () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    })
    return store
  }
  const stubRoutes = (writeStatuses: number[]) => {
    const writes = vi.fn(async () =>
      jsonResponse(writeStatuses.shift() ?? 200, {})
    )
    const creation = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            data: { user: { id: 'anon-2', isAnonymous: true } },
          }),
          { status: 200 }
        )
    )
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url === '/api/auth/anonymous' ? creation() : writes()
      )
    )
    return { writes, creation }
  }
  const submit = async (action: 'submit' | 'remove') => {
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root])
    boot()
    if (action === 'submit')
      ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    else ui.remove.listeners.get('click')?.()
    await flush()
    await flush()
  }

  it.each(['submit', 'remove'] as const)(
    'recovers the session once and retries the %s write on a stale guest shell',
    async (action) => {
      stubStorage()
      clearCachedShell()
      resetEnsureSession()
      storeAnonymousShell('anon-stale')
      const { writes, creation } = stubRoutes([401, 200])
      await submit(action)
      expect(creation).toHaveBeenCalledTimes(1)
      expect(writes).toHaveBeenCalledTimes(2)
    }
  )

  it('does not retry a real user 401', async () => {
    const store = stubStorage()
    clearCachedShell()
    resetEnsureSession()
    store.set(
      'anidev:shell:v1',
      JSON.stringify({
        user: {
          id: 'real-1',
          name: 'A',
          email: 'a@b.c',
          avatar: null,
          canVerifyEmail: false,
        },
        appearance: { themeCss: '', themeMode: 'dark' },
      })
    )
    const { writes, creation } = stubRoutes([401])
    await submit('submit')
    expect(creation).not.toHaveBeenCalled()
    expect(writes).toHaveBeenCalledTimes(1)
  })
})

describe('initAddToList stale undo', () => {
  const setup = () => {
    const ui = createFormRoot(authDataset('true'))
    ui.select.value = 'watching'
    stubDocument([ui.root])
    boot()
    const save = async (next: string) => {
      ui.select.value = next
      ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
      await flush()
    }
    return { ui, save }
  }

  it('locks the form while the Undo is on its way', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const { ui, save } = setup()
    await save('completed')
    let answer = (_: Response) => {}
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve
        })
    )
    const undone = lastToast(m).action?.run()
    await flush()
    expect(ui.submit.disabled).toBe(true)
    expect(ui.select.disabled).toBe(true)
    expect(ui.remove.disabled).toBe(true)
    answer(jsonResponse(200, {}))
    await undone
    await flush()
    expect(ui.submit.disabled).toBe(false)
  })

  it('leaves a newer status alone, on Undo and on Retry', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const { ui, save } = setup()
    await save('completed')
    const oldUndo = lastToast(m).action
    fetchMock.mockResolvedValueOnce(jsonResponse(500, {}))
    await oldUndo?.run()
    await flush()
    const oldRetry = lastToast(m).action
    await save('dropped')
    fetchMock.mockClear()
    await oldUndo?.run()
    await oldRetry?.run()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(ui.select.value).toBe('dropped')
  })
})
