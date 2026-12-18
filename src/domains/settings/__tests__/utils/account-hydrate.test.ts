// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/utils/account-hydrate
 */
import { bindAccountHydration } from '@settings/utils/account-hydrate'
import { ACCOUNT_LOADED_EVENT } from '@utils/client-session'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@settings/utils/account-sync', () => ({ syncAccountNow: vi.fn() }))

const account = { userId: 'u1', hasLook: false, settings: null }
const adopt = vi.fn()

bindAccountHydration()

beforeEach(() => {
  document.head.innerHTML = ''
  adopt.mockClear()
  window.adoptAccountSettings = adopt
})

const load = (detail: unknown) =>
  document.dispatchEvent(new CustomEvent(ACCOUNT_LOADED_EVENT, { detail }))

describe('account hydration of a cached page', () => {
  it('adds the account element and hands the account to the boot script', () => {
    load(account)

    const element = document.getElementById('account-settings')
    expect(JSON.parse(element?.textContent ?? '')).toEqual(account)
    expect(adopt).toHaveBeenCalledWith(account)
  })

  it('leaves a page that came with its account alone', () => {
    document.head.innerHTML = '<script id="account-settings"></script>'
    load(account)

    expect(adopt).not.toHaveBeenCalled()
  })

  it('puts the element back after a client navigation', () => {
    load(account)
    document.head.innerHTML = ''
    document.dispatchEvent(new Event('astro:page-load'))

    expect(document.getElementById('account-settings')).not.toBeNull()
  })

  it('forgets the account when the shell turns anonymous', () => {
    load(account)
    document.dispatchEvent(
      new CustomEvent(ACCOUNT_LOADED_EVENT, { detail: null })
    )
    expect(document.getElementById('account-settings')).toBeNull()

    document.head.innerHTML = ''
    document.dispatchEvent(new Event('astro:page-load'))
    expect(document.getElementById('account-settings')).toBeNull()

    const next = { userId: 'u2', hasLook: false, settings: null }
    load(next)
    expect(adopt).toHaveBeenLastCalledWith(next)
  })
})
