import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_LIST_STATUS,
  SUBMIT_LABELS,
} from '@user/components/add-to-list/constants'

const loadClientShellMock = vi.fn()

vi.mock('@utils/client-session', () => ({
  loadClientShell: () => loadClientShellMock(),
}))

const { fetchUserLists, hydrateAddToListRoots, invalidateUserListsCache } =
  await import('@user/components/add-to-list/hydrate')

const signedInShell = {
  user: {
    id: 'user-1',
    name: 'Spike',
    email: 'spike@bebop.space',
    avatar: null,
    canVerifyEmail: false,
  },
  appearance: { themeCss: '', themeMode: 'dark' as const },
}

const createClonedForm = (malId: string) => {
  const submitLabel = { textContent: SUBMIT_LABELS.add }
  const submit = {
    textContent: '',
    toggled: {} as Record<string, boolean>,
    querySelector: (sel: string) =>
      sel === '[data-list-submit-label]' ? submitLabel : null,
    toggleAttribute(name: string, force?: boolean) {
      this.toggled[name] = Boolean(force)
      return Boolean(force)
    },
  }
  const select = { value: DEFAULT_LIST_STATUS }
  const remove = { hidden: true }
  const formRoot = {
    dataset: { addToList: 'authenticated', malId, hasEntry: 'false' },
    querySelector: (sel: string) => {
      if (sel === '[data-list-select]') return select
      if (sel === '[data-list-submit]') return submit
      if (sel === '[data-list-remove]') return remove
      return null
    },
  }
  const fragment = {
    querySelector: (sel: string) =>
      sel === '[data-add-to-list]' ? formRoot : null,
  }
  return { fragment, formRoot, select, submit, submitLabel, remove }
}

const createAnonymousRoot = (malId: string) => {
  const cloned = createClonedForm(malId)
  const template = {
    content: { cloneNode: vi.fn(() => cloned.fragment) },
  }
  const replaceChildren = vi.fn()
  const root = {
    isConnected: true,
    dataset: { malId, variant: 'menu' },
    querySelector: (sel: string) =>
      sel === 'template[data-add-to-list-form-template]' ? template : null,
    replaceChildren,
  } as unknown as HTMLElement
  return { root, template, replaceChildren, ...cloned }
}

const okJson = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
  }) as Response

afterEach(() => {
  invalidateUserListsCache()
  loadClientShellMock.mockReset()
})

describe('hydrateAddToListRoots', () => {
  it('swaps in the empty form for a visitor without asking the lists API', async () => {
    loadClientShellMock.mockResolvedValue(null)
    const fetcher = vi.fn()
    const dispose = vi.fn()
    const bindForm = vi.fn(() => dispose)
    const ui = createAnonymousRoot('21')

    const disposers = await hydrateAddToListRoots(
      [ui.root],
      bindForm,
      () => false,
      fetcher
    )

    expect(fetcher).not.toHaveBeenCalled()
    expect(ui.formRoot.dataset.hasEntry).toBe('false')
    expect(ui.replaceChildren).toHaveBeenCalledWith(ui.fragment)
    expect(bindForm).toHaveBeenCalledWith(ui.formRoot)
    expect(disposers).toEqual([dispose])
  })

  it('loads the lists of an anonymous (guest) session like an account', async () => {
    loadClientShellMock.mockResolvedValue({
      ...signedInShell,
      user: { ...signedInShell.user, isAnonymous: true },
    })
    const fetcher = vi
      .fn()
      .mockResolvedValue(
        okJson({ data: [{ animeId: 21, status: 'watching' }], status: 200 })
      )
    const ui = createAnonymousRoot('21')
    await hydrateAddToListRoots([ui.root], vi.fn(), () => false, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(ui.formRoot.dataset.hasEntry).toBe('true')
  })

  it('hydrates an existing list entry and binds the form', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockResolvedValue(
      okJson({
        data: [
          { animeId: 21, status: 'completed', isFavorite: true, score: 9 },
        ],
        status: 200,
      })
    )
    const dispose = vi.fn()
    const bindForm = vi.fn(() => dispose)
    const ui = createAnonymousRoot('21')

    const disposers = await hydrateAddToListRoots(
      [ui.root],
      bindForm,
      () => false,
      fetcher
    )

    expect(fetcher).toHaveBeenCalledWith('/api/user/lists', {
      credentials: 'same-origin',
    })
    expect(ui.formRoot.dataset.hasEntry).toBe('true')
    expect(ui.select.value).toBe('completed')
    expect(ui.submit.toggled['data-in-list']).toBe(true)
    expect(ui.submitLabel.textContent).toBe(SUBMIT_LABELS.update)
    expect(ui.remove.hidden).toBe(false)
    expect(ui.replaceChildren).toHaveBeenCalledWith(ui.fragment)
    expect(bindForm).toHaveBeenCalledWith(ui.formRoot)
    expect(disposers).toEqual([dispose])
  })

  it('hydrates an empty form when the anime is not in the viewer list', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockResolvedValue(
      okJson({
        data: [
          { animeId: 1, status: 'watching', isFavorite: false, score: null },
        ],
        status: 200,
      })
    )
    const bindForm = vi.fn()
    const ui = createAnonymousRoot('21')

    await hydrateAddToListRoots([ui.root], bindForm, () => false, fetcher)

    expect(ui.formRoot.dataset.hasEntry).toBe('false')
    expect(ui.select.value).toBe(DEFAULT_LIST_STATUS)
    expect(ui.submit.toggled['data-in-list']).toBe(false)
    expect(ui.submitLabel.textContent).toBe(SUBMIT_LABELS.add)
    expect(ui.remove.hidden).toBe(true)
    expect(ui.replaceChildren).toHaveBeenCalledWith(ui.fragment)
  })

  it('reuses the single-flight lists cache until invalidated', async () => {
    const fetcher = vi.fn().mockResolvedValue(okJson({ data: [], status: 200 }))

    await Promise.all([fetchUserLists(fetcher), fetchUserLists(fetcher)])
    expect(fetcher).toHaveBeenCalledTimes(1)

    invalidateUserListsCache()
    await fetchUserLists(fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('aborts without mutating the DOM when cancelled while loading', async () => {
    let cancelled = false
    loadClientShellMock.mockImplementation(async () => {
      cancelled = true
      return signedInShell
    })
    const fetcher = vi.fn()
    const bindForm = vi.fn()
    const ui = createAnonymousRoot('21')

    await hydrateAddToListRoots([ui.root], bindForm, () => cancelled, fetcher)

    expect(fetcher).not.toHaveBeenCalled()
    expect(ui.replaceChildren).not.toHaveBeenCalled()
    expect(bindForm).not.toHaveBeenCalled()
  })

  it('clears the cache and keeps the prompt when the lists request fails', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 } as Response)
      .mockResolvedValueOnce(okJson({ data: [], status: 200 }))
    const bindForm = vi.fn()
    const ui = createAnonymousRoot('21')

    await hydrateAddToListRoots([ui.root], bindForm, () => false, fetcher)
    expect(ui.replaceChildren).not.toHaveBeenCalled()

    await hydrateAddToListRoots([ui.root], bindForm, () => false, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(ui.replaceChildren).toHaveBeenCalledTimes(1)
  })
})
