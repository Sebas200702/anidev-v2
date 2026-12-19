// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  announce: vi.fn(),
  savePreferences: vi.fn(),
  bindThemeControls: vi.fn(),
  updateCachedAppearance: vi.fn(),
  invalidateCachedShell: vi.fn(),
}))
vi.mock('@settings/components/settings-page/script', () => ({
  announce: m.announce,
}))
vi.mock('@user/components/onboarding-step/script', () => ({
  savePreferences: m.savePreferences,
}))
vi.mock('@user/components/onboarding-theme/controls', () => ({
  bindThemeControls: m.bindThemeControls,
}))
vi.mock('@utils/client-session', () => ({
  updateCachedAppearance: m.updateCachedAppearance,
  invalidateCachedShell: m.invalidateCachedShell,
}))
vi.mock('@utils/theme', () => ({
  buildAppearanceCss: (a: { mode: string }) => `css:${a.mode}`,
}))

import { initThemePanel } from '@settings/components/theme-panel/script'
import { APPEARANCE_KEY, THEME_CSS_KEY } from '@settings/constants'

let storage: Storage
let dispose: (() => void) | undefined
const appearance = { mode: 'dark' }

const options = () =>
  m.bindThemeControls.mock.calls[0]?.[0] as {
    kept: unknown
    signal: AbortSignal
    onChange: (a: unknown) => void
  }

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  storage = installMemoryStorage()
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.useRealTimers()
})

describe('initThemePanel', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initThemePanel()).toBeUndefined()
  })

  it('keeps the form from submitting', () => {
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    const event = new Event('submit', { cancelable: true })
    document.querySelector('form')?.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })

  it('saves a visitor look in the browser after the delay', async () => {
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange(appearance)
    expect(storage.getItem(APPEARANCE_KEY)).toBeNull()
    await vi.advanceTimersByTimeAsync(500)
    expect(storage.getItem(APPEARANCE_KEY)).toBe('{"mode":"dark"}')
    expect(storage.getItem(THEME_CSS_KEY)).toBe('css:dark')
    expect(m.announce).toHaveBeenCalledWith('Saved')
    expect(m.savePreferences).not.toHaveBeenCalled()
    expect(m.invalidateCachedShell).not.toHaveBeenCalled()
  })

  it('debounces quick changes into one save', async () => {
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange({ mode: 'light' })
    await vi.advanceTimersByTimeAsync(300)
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(storage.getItem(APPEARANCE_KEY)).toBe('{"mode":"dark"}')
    expect(m.announce).toHaveBeenCalledTimes(1)
  })

  it('hands a visitor look back to the controls', () => {
    storage.setItem(APPEARANCE_KEY, '{"mode":"light"}')
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    expect(options().kept).toEqual({ mode: 'light' })
  })

  it('ignores a broken stored look', () => {
    storage.setItem(APPEARANCE_KEY, '{nope')
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    expect(options().kept).toBeUndefined()
  })

  it('saves for an account and refreshes the cached shell', async () => {
    m.savePreferences.mockResolvedValue(true)
    document.body.innerHTML = '<form data-theme-panel data-user-id="u1"></form>'
    dispose = initThemePanel()
    expect(options().kept).toBeUndefined()
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(m.savePreferences).toHaveBeenCalledWith('u1', { appearance })
    expect(m.updateCachedAppearance).toHaveBeenCalledWith({
      themeCss: 'css:dark',
      themeMode: 'dark',
    })
    expect(m.invalidateCachedShell).toHaveBeenCalled()
    expect(m.announce).toHaveBeenCalledWith('Saved')
  })

  it('says so when the account could not be saved', async () => {
    m.savePreferences.mockResolvedValue(false)
    document.body.innerHTML = '<form data-theme-panel data-user-id="u1"></form>'
    dispose = initThemePanel()
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(m.updateCachedAppearance).not.toHaveBeenCalled()
    expect(m.announce).toHaveBeenCalledWith('Could not save it')
  })

  it('says so when the browser storage is blocked', async () => {
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(m.announce).toHaveBeenCalledWith('Could not save it')
  })
})
