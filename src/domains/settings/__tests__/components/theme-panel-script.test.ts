// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

vi.mock('@config/env')
const f = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => f)
const m = vi.hoisted(() => ({
  apply: vi.fn(),
  savePreferences: vi.fn(),
  bindThemeControls: vi.fn(),
  updateCachedAppearance: vi.fn(),
  invalidateCachedShell: vi.fn(),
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
vi.mock('@utils/theme', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/theme')>()),
  buildAppearanceCss: (a: { mode: string }) => `css:${a.mode}`,
}))

import { dismissChangeToasts } from '@settings/utils/change-toast'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initThemePanel } from '@settings/components/theme-panel/script'
import { APPEARANCE_KEY, THEME_CSS_KEY } from '@settings/constants'
import { DEFAULT_THEME } from '@utils/theme'

let storage: Storage
let dispose: (() => void) | undefined
const appearance = { mode: 'dark' }

const options = () =>
  m.bindThemeControls.mock.calls[0]?.[0] as {
    kept: unknown
    signal: AbortSignal
    onChange: (a: unknown, options?: { isSilent: boolean }) => void
  }

beforeEach(() => {
  dismissChangeToasts()
  vi.clearAllMocks()
  vi.useFakeTimers()
  vi.advanceTimersByTime(60_000)
  m.bindThemeControls.mockReturnValue(
    Object.assign(() => ({ mode: 'system' }), { apply: m.apply })
  )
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
    expect(lastToast(f).title).toBe('Theme saved')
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
    expect(f.toast).toHaveBeenCalledTimes(1)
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
    expect(lastToast(f).title).toBe('Theme saved')
  })

  it('says so when the account could not be saved', async () => {
    m.savePreferences.mockResolvedValue(false)
    document.body.innerHTML = '<form data-theme-panel data-user-id="u1"></form>'
    dispose = initThemePanel()
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(m.updateCachedAppearance).not.toHaveBeenCalled()
    expect(lastToast(f)).toMatchObject({
      kind: 'error',
      title: 'Could not save your theme',
      action: { label: 'Retry' },
    })
  })

  it('says so when the browser storage is blocked', async () => {
    vi.spyOn(storage, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    expect(lastToast(f)).toMatchObject({
      kind: 'error',
      title: 'Could not save your theme',
      action: { label: 'Retry' },
    })
  })

  it('goes back to the look from before with Undo', async () => {
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange({ mode: 'light' })
    await vi.advanceTimersByTimeAsync(500)
    options().onChange(appearance)
    await vi.advanceTimersByTimeAsync(500)
    await lastToast(f).action?.run()
    expect(m.apply).toHaveBeenCalledWith({ mode: 'system' })
    expect(storage.getItem(APPEARANCE_KEY)).toBe('{"mode":"system"}')
    expect(storage.getItem(THEME_CSS_KEY)).toBe('css:system')
  })

  it('saves in silence what says so itself, and nothing unchanged', async () => {
    document.body.innerHTML = '<form data-theme-panel></form>'
    dispose = initThemePanel()
    options().onChange({ mode: 'system' })
    await vi.advanceTimersByTimeAsync(500)
    options().onChange(appearance, { isSilent: true })
    await vi.advanceTimersByTimeAsync(500)
    expect(storage.getItem(APPEARANCE_KEY)).toBe('{"mode":"dark"}')
    expect(f.toast).not.toHaveBeenCalled()
  })
})

describe('a theme whose deletion cannot be saved', () => {
  const theme = { id: 'c1', name: 'Mine' }
  const kept = { mode: 'dark', themeId: 'c1', customThemes: [theme] }

  it('returns, active again, with only the error and its Retry', async () => {
    let current: unknown = kept
    m.apply.mockImplementation((next: unknown) => {
      current = next
    })
    m.bindThemeControls.mockReturnValue(
      Object.assign(() => current, { apply: m.apply })
    )
    m.savePreferences.mockResolvedValue(false)
    document.body.innerHTML = '<form data-theme-panel data-user-id="u1"></form>'
    dispose = initThemePanel()
    current = { mode: 'dark', themeId: DEFAULT_THEME.id, customThemes: [] }
    options().onChange(current, { isSilent: true })
    await vi.advanceTimersByTimeAsync(500)
    expect(current).toEqual(kept)
    expect(f.dismissToast).toHaveBeenCalledWith('theme-deleted')
    expect(lastToast(f)).toMatchObject({
      kind: 'error',
      action: { label: 'Retry' },
    })
    m.savePreferences.mockResolvedValue(true)
    await lastToast(f).action?.run()
    expect(current).toMatchObject({
      themeId: DEFAULT_THEME.id,
      customThemes: [],
    })
    expect(m.savePreferences).toHaveBeenLastCalledWith('u1', {
      appearance: current,
    })
  })
})

describe('Undo while the deletion is still being saved', () => {
  const theme = { id: 'c1', name: 'Mine' }
  const kept = { mode: 'dark', themeId: 'c1', customThemes: [theme] }

  it.each([true, false])('leaves no error (first save %s)', async (isSaved) => {
    let current: unknown = kept
    m.apply.mockImplementation((next: unknown) => {
      current = next
    })
    m.bindThemeControls.mockReturnValue(
      Object.assign(() => current, { apply: m.apply })
    )
    let answer = (_: boolean) => {}
    m.savePreferences.mockReset()
    m.savePreferences.mockResolvedValue(true).mockImplementationOnce(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve
        })
    )
    document.body.innerHTML = '<form data-theme-panel data-user-id="u1"></form>'
    dispose = initThemePanel()
    current = { mode: 'dark', themeId: DEFAULT_THEME.id, customThemes: [] }
    options().onChange(current, { isSilent: true })
    await vi.advanceTimersByTimeAsync(500)
    current = kept
    options().onChange(kept, { isSilent: true })
    answer(isSaved)
    await vi.advanceTimersByTimeAsync(500)
    expect(f.toast).not.toHaveBeenCalled()
    expect(current).toEqual(kept)
    expect(m.savePreferences).toHaveBeenLastCalledWith('u1', {
      appearance: kept,
    })
  })
})
