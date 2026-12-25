// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')
const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)

import { dismissChangeToasts } from '@settings/utils/change-toast'
import {
  lastToast,
  pressToast,
} from '@settings/__tests__/support/feedback-mocks'
import { SETTINGS_KEYS, SYNC_MODE_KEY } from '@settings/constants'
import { initDataPanel } from '@settings/components/data-panel/script'
import { sanitizePrefs } from '@player/services/persistence/prefs'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
let dispose: (() => void) | undefined
let events: string[]
let listener: AbortController

const html = `<div data-data-panel>
  <input type="checkbox" name="sync" />
  <label><input type="file" name="file" /></label>
  <button data-data-export>Export</button>
  <button data-data-reset="all">Reset</button>
  <button data-data-reset="titles">Titles</button>
</div>`
const click = async (selector: string) => {
  ;(document.querySelector(selector) as HTMLElement).click()
  await flush()
}
const pick = async (file: File) => {
  const input = document.querySelector('[name=file]') as HTMLInputElement
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  await flush()
}

beforeEach(() => {
  dismissChangeToasts()
  installEnumerableStorage()
  vi.clearAllMocks()
  document.body.innerHTML = html
  events = []
  listener = new AbortController()
  window.addEventListener('storage', (e) => events.push(String(e.key)), {
    signal: listener.signal,
  })
})
afterEach(() => {
  listener.abort()
  dispose?.()
  dispose = undefined
  localStorage.clear()
  vi.unstubAllGlobals()
})

describe('initDataPanel', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initDataPanel()).toBeUndefined()
  })

  it('shows sync on unless the device opted out', () => {
    dispose = initDataPanel()
    const sync = document.querySelector('[name=sync]') as HTMLInputElement
    expect(sync.checked).toBe(true)
    dispose?.()
    localStorage.setItem(SYNC_MODE_KEY, 'off')
    dispose = initDataPanel()
    expect(sync.checked).toBe(false)
  })

  it('stores the sync choice and tells the groups', async () => {
    dispose = initDataPanel()
    const sync = document.querySelector('[name=sync]') as HTMLInputElement
    sync.checked = false
    sync.dispatchEvent(new Event('change', { bubbles: true }))
    expect(localStorage.getItem(SYNC_MODE_KEY)).toBe('off')
    expect(events).toHaveLength(Object.keys(SETTINGS_KEYS).length)
    sync.checked = true
    sync.dispatchEvent(new Event('change', { bubbles: true }))
    expect(localStorage.getItem(SYNC_MODE_KEY)).toBeNull()
    expect(lastToast(m).title).toBe('Saved')
    await pressToast(m)
    expect(localStorage.getItem(SYNC_MODE_KEY)).toBeNull()
    expect(sync.checked).toBe(true)
  })

  it('exports the snapshot as a file', () => {
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    dispose = initDataPanel()
    ;(document.querySelector('[data-data-export]') as HTMLElement).click()
    expect(create).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
    expect(lastToast(m).title).toBe('Preferences exported')
    expect(revoke).toHaveBeenCalledWith('blob:x')
  })

  it('asks before importing, then offers to undo', async () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":0}')
    dispose = initDataPanel()
    await pick(
      new File([JSON.stringify({ site: { a: 1 }, nope: { b: 2 } })], 'p.json')
    )
    expect(m.confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        anchor: document.querySelector('label'),
        title: 'Import preferences?',
        tone: 'default',
      })
    )
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
    expect(lastToast(m).title).toBe('Preferences imported')
    events = []
    await pressToast(m)
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":0}')
    expect(events).toContain(SETTINGS_KEYS.site)
  })

  it('imports nothing when the question is cancelled', async () => {
    m.confirmAction.mockResolvedValueOnce(null)
    dispose = initDataPanel()
    await pick(new File(['{"site":{"a":1}}'], 'p.json'))
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBeNull()
    expect(m.toast).not.toHaveBeenCalled()
  })

  it.each([
    ['not json', '{{'],
    ['an array', '[]'],
    ['no known group', '{"x":{}}'],
  ])('rejects a file with %s', async (_name, body) => {
    dispose = initDataPanel()
    await pick(new File([body], 'p.json'))
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'That file does not work',
    })
    expect(m.confirmAction).not.toHaveBeenCalled()
  })

  it('rejects a file that is too large', async () => {
    dispose = initDataPanel()
    await pick(new File(['x'.repeat(20_000)], 'p.json'))
    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'That file does not work',
    })
    expect(m.confirmAction).not.toHaveBeenCalled()
  })

  it('ignores a change without a file', async () => {
    dispose = initDataPanel()
    const input = document.querySelector('[name=file]') as HTMLInputElement
    input.dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
    expect(m.toast).not.toHaveBeenCalled()
  })

  it('asks before resetting all, then offers to undo', async () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    m.confirmAction.mockResolvedValueOnce(null)
    dispose = initDataPanel()
    await click('[data-data-reset=all]')
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
    expect(m.toast).not.toHaveBeenCalled()
    await click('[data-data-reset=all]')
    expect(m.confirmAction).toHaveBeenLastCalledWith(
      expect.objectContaining({
        anchor: document.querySelector('[data-data-reset=all]'),
        title: 'Reset all preferences?',
        tone: 'default',
      })
    )
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{}')
    expect(lastToast(m).title).toBe('Settings reset')
    await pressToast(m)
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
  })

  it('says that a visitor loses the name and picture too', async () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"profile":{"name":"Aoi"}}')
    dispose = initDataPanel()
    await click('[data-data-reset=all]')
    expect(m.confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.stringContaining('name and picture'),
      })
    )
  })

  it('forgets per-title languages only and brings them back', async () => {
    localStorage.setItem('anidev:player:episode-language:1', 'x')
    localStorage.setItem('anidev:manga:language:2', 'y')
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    dispose = initDataPanel()
    await click('[data-data-reset=titles]')
    expect(localStorage.getItem('anidev:player:episode-language:1')).toBeNull()
    expect(localStorage.getItem('anidev:manga:language:2')).toBeNull()
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
    expect(lastToast(m).title).toBe('Settings reset')
    await pressToast(m)
    expect(localStorage.getItem('anidev:player:episode-language:1')).toBe('x')
    expect(localStorage.getItem('anidev:manga:language:2')).toBe('y')
  })
})

describe('Undo keeps what was edited after', () => {
  const read = (group: keyof typeof SETTINGS_KEYS) =>
    JSON.parse(localStorage.getItem(SETTINGS_KEYS[group]) ?? '{}')

  it('after a reset of everything', async () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1,"b":{"c":2}}')
    dispose = initDataPanel()
    await click('[data-data-reset=all]')
    localStorage.setItem(SETTINGS_KEYS.site, '{"b":{"d":3}}')
    await pressToast(m)
    expect(read('site')).toEqual({ a: 1, b: { c: 2, d: 3 } })
  })

  it('after an import', async () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":0,"b":0}')
    dispose = initDataPanel()
    await pick(new File(['{"site":{"a":1,"b":1}}'], 'p.json'))
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1,"b":7}')
    await pressToast(m)
    expect(read('site')).toEqual({ a: 0, b: 7 })
  })

  it('after a reset of the choices per title', async () => {
    localStorage.setItem('anidev:manga:language:2', 'y')
    dispose = initDataPanel()
    await click('[data-data-reset=titles]')
    localStorage.setItem('anidev:manga:language:2', 'z')
    await pressToast(m)
    expect(localStorage.getItem('anidev:manga:language:2')).toBe('z')
  })
})

describe('Undo after the player stored its defaults', () => {
  /** What the player writes on any change: every field. */
  const playerSaves = (change: object) => {
    const now = JSON.parse(localStorage.getItem(SETTINGS_KEYS.player) ?? '{}')
    localStorage.setItem(
      SETTINGS_KEYS.player,
      JSON.stringify(sanitizePrefs({ ...now, ...change }))
    )
  }
  const stored = () =>
    JSON.parse(localStorage.getItem(SETTINGS_KEYS.player) ?? '{}')
  const chosen = { controls: { rate: 1.5 }, video: { resume: 'ask' } }

  it('brings a reset value back and keeps the new one', async () => {
    localStorage.setItem(SETTINGS_KEYS.player, JSON.stringify(chosen))
    dispose = initDataPanel()
    await click('[data-data-reset=all]')
    playerSaves({ volume: 0.3 })
    await pressToast(m)
    expect(stored()).toMatchObject({ ...chosen, volume: 0.3 })
  })

  it('does the same after an import', async () => {
    localStorage.setItem(SETTINGS_KEYS.player, JSON.stringify(chosen))
    dispose = initDataPanel()
    await pick(new File(['{"player":{"isMuted":true}}'], 'p.json'))
    playerSaves({ volume: 0.3 })
    await pressToast(m)
    expect(stored()).toMatchObject({ ...chosen, volume: 0.3 })
    expect(stored().isMuted ?? false).toBe(false)
  })
})
