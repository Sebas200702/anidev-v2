// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')
const announce = vi.hoisted(() => vi.fn())
vi.mock('@settings/components/settings-page/script', () => ({ announce }))

import { SETTINGS_KEYS, SYNC_MODE_KEY } from '@settings/constants'
import { initDataPanel } from '@settings/components/data-panel/script'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
let dispose: (() => void) | undefined
let events: string[]
let listener: AbortController

const html = `<div data-data-panel>
  <input type="checkbox" name="sync" />
  <input type="file" name="file" />
  <button data-data-export>Export</button>
  <button data-data-reset="all">Reset</button>
  <button data-data-reset="titles">Titles</button>
</div>`
const click = (selector: string) => {
  const button = document.querySelector(selector) as HTMLElement
  button.click()
  button.click()
}
const pick = async (file: File) => {
  const input = document.querySelector('[name=file]') as HTMLInputElement
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
}

beforeEach(() => {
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

  it('stores the sync choice and tells the groups', () => {
    dispose = initDataPanel()
    const sync = document.querySelector('[name=sync]') as HTMLInputElement
    sync.checked = false
    sync.dispatchEvent(new Event('change', { bubbles: true }))
    expect(localStorage.getItem(SYNC_MODE_KEY)).toBe('off')
    expect(events).toHaveLength(Object.keys(SETTINGS_KEYS).length)
    sync.checked = true
    sync.dispatchEvent(new Event('change', { bubbles: true }))
    expect(localStorage.getItem(SYNC_MODE_KEY)).toBeNull()
    expect(announce).toHaveBeenCalledWith('Saved')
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
    expect(revoke).toHaveBeenCalledWith('blob:x')
  })

  it('imports the known groups of a file', async () => {
    dispose = initDataPanel()
    await pick(
      new File([JSON.stringify({ site: { a: 1 }, nope: { b: 2 } })], 'p.json')
    )
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
    expect(announce).toHaveBeenCalledWith('Preferences imported')
  })

  it.each([
    ['not json', '{{'],
    ['an array', '[]'],
    ['no known group', '{"x":{}}'],
  ])('rejects a file with %s', async (_name, body) => {
    dispose = initDataPanel()
    await pick(new File([body], 'p.json'))
    expect(announce).toHaveBeenCalledWith('That file does not work')
  })

  it('rejects a file that is too large', async () => {
    dispose = initDataPanel()
    await pick(new File(['x'.repeat(20_000)], 'p.json'))
    expect(announce).toHaveBeenCalledWith('That file does not work')
  })

  it('ignores a change without a file', async () => {
    dispose = initDataPanel()
    const input = document.querySelector('[name=file]') as HTMLInputElement
    input.dispatchEvent(new Event('change', { bubbles: true }))
    await flush()
    expect(announce).not.toHaveBeenCalled()
  })

  it('resets every group to empty after a confirmed press', () => {
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    dispose = initDataPanel()
    ;(document.querySelector('[data-data-reset=all]') as HTMLElement).click()
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
    click('[data-data-reset=all]')
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{}')
    expect(announce).toHaveBeenCalledWith('Back to default')
  })

  it('forgets per-title languages only', () => {
    localStorage.setItem('anidev:player:episode-language:1', 'x')
    localStorage.setItem('anidev:manga:language:2', 'y')
    localStorage.setItem(SETTINGS_KEYS.site, '{"a":1}')
    dispose = initDataPanel()
    click('[data-data-reset=titles]')
    expect(localStorage.getItem('anidev:player:episode-language:1')).toBeNull()
    expect(localStorage.getItem('anidev:manga:language:2')).toBeNull()
    expect(localStorage.getItem(SETTINGS_KEYS.site)).toBe('{"a":1}')
  })
})
