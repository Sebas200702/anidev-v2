// @vitest-environment happy-dom
import { initAccountMenu } from '@components/account-menu/script'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let stop: () => void
const getMenu = () => document.querySelector('details') as HTMLDetailsElement
const getButton = () =>
  document.querySelector('[data-sign-out]') as HTMLButtonElement

beforeEach(() => {
  document.body.innerHTML = `
    <details data-account-menu open><summary>Account</summary>
      <button data-sign-out><span data-sign-out-label>Sign out</span></button>
    </details><main></main>`
  stop = initAccountMenu()
})
afterEach(() => {
  stop()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('closes with a press outside or Escape', () => {
  document.querySelector('main')?.click()
  expect(getMenu().open).toBe(false)
  getMenu().open = true
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  expect(getMenu().open).toBe(false)
})

it.each([200, 401])('reloads once signed out (%i)', async (status) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response('', { status }))
  )
  const reload = vi.spyOn(window.location, 'reload').mockReturnValue()
  getButton().click()
  expect(getMenu().open).toBe(true)
  await vi.waitFor(() => expect(reload).toHaveBeenCalled())
})

it('says when signing out fails, and lets the user retry', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  getButton().click()
  await vi.waitFor(() => expect(getButton().textContent).toMatch(/Try again/))
  expect(getButton().disabled).toBe(false)
})
