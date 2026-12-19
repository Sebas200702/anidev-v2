// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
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

it('only emits the sign-out script when a user is signed in', () => {
  const source = readFileSync(
    resolve(
      process.cwd(),
      'src/shared/components/account-menu/account-menu.astro'
    ),
    'utf8'
  )
  expect(source).not.toContain('<script')
  expect(source).toContain('{!guest && <AccountSignOutScript />}')
})
