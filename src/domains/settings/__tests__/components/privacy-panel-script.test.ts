// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')
const announce = vi.hoisted(() => vi.fn())
vi.mock('@settings/components/settings-page/script', () => ({ announce }))
const shell = vi.hoisted(() => ({ id: null as string | null }))
vi.mock('@utils/client-session', () => ({
  readCachedShell: () => (shell.id ? { user: { id: shell.id } } : null),
}))

import { LOCAL_PROGRESS_KEY } from '@player/constants'
import { PROGRESS_STORAGE_PREFIX } from '@player/engines/manga/constants'
import { initPrivacyPanel } from '@settings/components/privacy-panel/script'

const fetchMock = vi.fn()
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const press = (kind: string) => {
  const button = document.querySelector(
    `[data-privacy-clear=${kind}]`
  ) as HTMLButtonElement
  button.click()
  button.click()
  return button
}
let dispose: (() => void) | undefined

beforeEach(() => {
  installEnumerableStorage()
  shell.id = null
  vi.clearAllMocks()
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValue({ ok: true })
  document.body.innerHTML = `<div data-privacy-panel>
    <button data-privacy-clear="episodes">Episodes</button>
    <button data-privacy-clear="chapters">Chapters</button>
    <button data-privacy-clear="searches">Searches</button>
  </div>`
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('initPrivacyPanel with a guest session', () => {
  it('clears the server copy of the episodes of an anonymous session too', async () => {
    shell.id = 'anon'
    dispose = initPrivacyPanel()
    press('episodes')
    await flush()
    expect(fetchMock).toHaveBeenCalledWith('/api/user/watch-progress', {
      method: 'DELETE',
    })
  })
})

describe('initPrivacyPanel', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initPrivacyPanel()).toBeUndefined()
  })

  it('needs a second press before clearing', async () => {
    dispose = initPrivacyPanel()
    localStorage.setItem(LOCAL_PROGRESS_KEY, '1')
    ;(
      document.querySelector('[data-privacy-clear=episodes]') as HTMLElement
    ).click()
    await flush()
    expect(localStorage.getItem(LOCAL_PROGRESS_KEY)).toBe('1')
    expect(announce).not.toHaveBeenCalled()
  })

  it('clears local episode progress for a visitor', async () => {
    dispose = initPrivacyPanel()
    localStorage.setItem(`${LOCAL_PROGRESS_KEY}:guest`, '1')
    localStorage.setItem(LOCAL_PROGRESS_KEY, '1')
    press('episodes')
    await flush()
    expect(localStorage.getItem(`${LOCAL_PROGRESS_KEY}:guest`)).toBeNull()
    expect(localStorage.getItem(LOCAL_PROGRESS_KEY)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
    expect(announce).toHaveBeenCalledWith('Cleared')
  })

  it('also clears the account progress when signed in', async () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<script id="account-settings" type="application/json">{}</script>'
    )
    dispose = initPrivacyPanel()
    press('episodes')
    await flush()
    expect(fetchMock).toHaveBeenCalledWith('/api/user/watch-progress', {
      method: 'DELETE',
    })
  })

  it('removes stored chapter progress only', async () => {
    dispose = initPrivacyPanel()
    localStorage.setItem(`${PROGRESS_STORAGE_PREFIX}:guest:api:1:2`, 'x')
    localStorage.setItem(`${PROGRESS_STORAGE_PREFIX}:api:1:3`, 'x')
    localStorage.setItem('other', 'y')
    press('chapters')
    await flush()
    expect(
      localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}:guest:api:1:2`)
    ).toBeNull()
    expect(
      localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}:api:1:3`)
    ).toBeNull()
    expect(localStorage.getItem('other')).toBe('y')
  })

  it('clears only the current account, never another one', async () => {
    shell.id = 'a'
    dispose = initPrivacyPanel()
    const keys = [
      `${LOCAL_PROGRESS_KEY}:user:a`,
      `${LOCAL_PROGRESS_KEY}:user:b`,
      `${PROGRESS_STORAGE_PREFIX}:user:a:api:1:2`,
      `${PROGRESS_STORAGE_PREFIX}:user:b:api:1:2`,
    ]
    for (const key of keys) localStorage.setItem(key, '1')
    press('episodes')
    press('chapters')
    await flush()
    expect(keys.map((key) => localStorage.getItem(key))).toEqual([
      null,
      '1',
      null,
      '1',
    ])
  })

  it('clears the search history through the API', async () => {
    dispose = initPrivacyPanel()
    press('searches')
    await flush()
    expect(fetchMock).toHaveBeenCalledWith('/api/search-history', {
      method: 'DELETE',
    })
    expect(announce).toHaveBeenCalledWith('Cleared')
  })

  it('reports a failure and lets the user try again', async () => {
    fetchMock.mockResolvedValue({ ok: false })
    dispose = initPrivacyPanel()
    const button = press('searches')
    await flush()
    expect(announce).toHaveBeenCalledWith('Could not clear it. Try again')
    expect(button.disabled).toBe(false)
  })

  it('ignores clicks outside the buttons and stops after dispose', async () => {
    dispose = initPrivacyPanel()
    ;(document.querySelector('[data-privacy-panel]') as HTMLElement).click()
    dispose?.()
    press('searches')
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
