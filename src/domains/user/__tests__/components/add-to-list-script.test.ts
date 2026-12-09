import { afterEach, describe, expect, it, vi } from 'vitest'
import { SUBMIT_LABELS } from '@user/components/add-to-list/constants'
import { initAddToList } from '@user/components/add-to-list/script'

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
    '[data-list-message]': createControl(),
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
    status: parts['[data-list-message]'],
  }
}

const createAnonymousRoot = (omit?: string) => {
  const trigger = createControl()
  const note = createControl()
  const root = {
    dataset: { addToList: 'anonymous' },
    querySelector: (selector: string) => {
      if (selector === omit) return null
      if (selector === '[data-sign-in-trigger]') return trigger
      if (selector === '[data-sign-in-note]') return note
      return null
    },
  }
  return { root, trigger, note }
}

const stubDocument = (roots: unknown[], activeElement: unknown = null) =>
  vi.stubGlobal('document', {
    activeElement,
    querySelectorAll: (selector: string) =>
      selector === '[data-add-to-list]' ? roots : [],
  })

const jsonResponse = (status: number, body: unknown) =>
  ({ status, json: async () => body }) as Response

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

afterEach(() => {
  vi.unstubAllGlobals()
})

const authDataset = (hasEntry: string) => ({
  addToList: 'authenticated',
  malId: '21',
  hasEntry,
})

describe('initAddToList (authenticated form)', () => {
  it('PUTs the selected status and flips to the update state on success', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'watching'
    stubDocument([ui.root])
    const preventDefault = vi.fn()

    initAddToList()
    ui.form.listeners.get('submit')?.({ preventDefault })

    expect(preventDefault).toHaveBeenCalled()
    expect(ui.status.textContent).toBe('Saving…')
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
    expect(ui.status.textContent).toBe('Saved to your list.')
  })

  it('falls back to the default status for an unknown select value', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('false'))
    ui.select.value = 'hacked'
    stubDocument([ui.root])

    initAddToList()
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

    initAddToList()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()

    expect(ui.root.dataset).toMatchObject({ hasEntry: 'false' })
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.add)
    expect(ui.remove.hidden).toBe(true)
    expect(ui.status.textContent).toBe('Bad status')
    expect(ui.submit.disabled).toBe(false)
  })

  it('announces an expired session on a 401', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(401, {})))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root])

    initAddToList()
    ui.form.listeners.get('submit')?.({ preventDefault: vi.fn() })
    await flush()

    expect(ui.status.textContent).toBe('Your session expired. Sign in again.')
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'true' })
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.update)
  })

  it('DELETEs with only the id and hands focus to submit when removing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, {}))
    vi.stubGlobal('fetch', fetchMock)
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root], ui.remove)

    initAddToList()
    ui.remove.listeners.get('click')?.()
    expect(ui.submit.focus).toHaveBeenCalledOnce()
    await flush()

    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('DELETE')
    expect(JSON.parse(init.body)).toEqual({ animeId: 21 })
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'false' })
    expect(ui.remove.hidden).toBe(true)
    expect(ui.submit.textContent).toBe(SUBMIT_LABELS.add)
    expect(ui.status.textContent).toBe('Removed from your list.')
  })

  it('keeps focus untouched when remove is not the focused control', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, {})))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root], null)

    initAddToList()
    ui.remove.listeners.get('click')?.()
    await flush()

    expect(ui.submit.focus).not.toHaveBeenCalled()
  })

  it('reports a generic failure when the request rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    const ui = createFormRoot(authDataset('true'))
    stubDocument([ui.root])

    initAddToList()
    ui.remove.listeners.get('click')?.()
    await flush()

    expect(ui.status.textContent).toBe('Could not update your list. Try again.')
    expect(ui.root.dataset).toMatchObject({ hasEntry: 'true' })
    expect(ui.remove.hidden).toBe(false)
  })

  it.each([
    ['form', '[data-list-form]'],
    ['select', '[data-list-select]'],
    ['submit', '[data-list-submit]'],
    ['remove', '[data-list-remove]'],
    ['status', '[data-list-message]'],
  ])('binds nothing when the %s element is missing', (_name, selector) => {
    const ui = createFormRoot(authDataset('false'), selector)
    stubDocument([ui.root])

    const dispose = initAddToList()

    expect(ui.form.listeners.size).toBe(0)
    expect(ui.remove.listeners.size).toBe(0)
    expect(() => dispose()).not.toThrow()
  })

  it('binds nothing when the mal id is not an integer', () => {
    const ui = createFormRoot({ addToList: 'authenticated', malId: 'abc' })
    stubDocument([ui.root])

    initAddToList()

    expect(ui.form.listeners.size).toBe(0)
  })

  it('removes the listeners when the disposer runs', () => {
    const ui = createFormRoot(authDataset('false'))
    stubDocument([ui.root])

    const dispose = initAddToList()
    expect(ui.form.listeners.size).toBe(1)
    expect(ui.remove.listeners.size).toBe(1)
    dispose()

    expect(ui.form.listeners.size).toBe(0)
    expect(ui.remove.listeners.size).toBe(0)
  })
})

describe('initAddToList (anonymous)', () => {
  it('shows the sign-in note and expands the trigger on click', () => {
    const ui = createAnonymousRoot()
    stubDocument([ui.root])

    initAddToList()
    ui.trigger.listeners.get('click')?.()

    expect(ui.note.textContent).toBe('Sign in to add this anime to your lists.')
    expect(ui.trigger.attributes['aria-expanded']).toBe('true')
  })

  it('binds nothing when the note is missing', () => {
    const ui = createAnonymousRoot('[data-sign-in-note]')
    stubDocument([ui.root])

    const dispose = initAddToList()

    expect(ui.trigger.listeners.size).toBe(0)
    expect(() => dispose()).not.toThrow()
  })

  it('binds nothing when the trigger is missing', () => {
    const ui = createAnonymousRoot('[data-sign-in-trigger]')
    stubDocument([ui.root])

    initAddToList()

    expect(ui.note.textContent).toBe('')
  })

  it('removes the click listener when the disposer runs', () => {
    const ui = createAnonymousRoot()
    stubDocument([ui.root])

    const dispose = initAddToList()
    expect(ui.trigger.listeners.size).toBe(1)
    dispose()

    expect(ui.trigger.listeners.size).toBe(0)
  })
})
