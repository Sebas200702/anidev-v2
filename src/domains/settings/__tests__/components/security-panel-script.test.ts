// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  announce: vi.fn(),
  setFormAlert: vi.fn(),
  setFormPending: vi.fn(),
  isFormPending: vi.fn(() => false),
  setFieldError: vi.fn(),
  clearFieldState: vi.fn(),
  initPasswordToggles: vi.fn(),
  updateMeter: vi.fn(),
}))
vi.mock('@settings/components/settings-page/script', () => ({
  announce: m.announce,
}))
vi.mock('@auth/components/auth-form/meter', () => ({
  createMeter: () => m.updateMeter,
}))
vi.mock('@components/form-alert/script', () => ({
  setFormAlert: m.setFormAlert,
}))
vi.mock('@components/submit-button/script', () => ({
  setFormPending: m.setFormPending,
  isFormPending: m.isFormPending,
}))
vi.mock('@components/text-field/script', () => ({
  setFieldError: m.setFieldError,
  clearFieldState: m.clearFieldState,
  initPasswordToggles: m.initPasswordToggles,
}))

import { initSecurityPanel } from '@settings/components/security-panel/script'

const fetchMock = vi.fn()
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
let dispose: (() => void) | undefined

const form = () => document.querySelector('form') as HTMLFormElement
const field = (name: string) =>
  document.querySelector(`[name=${name}]`) as HTMLInputElement
const submit = async () => {
  form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await flush()
}
const setup = (withCurrent: boolean) => {
  document.body.innerHTML = `<div data-security-panel>
    <button data-security-action="/api/sessions/1">Close</button>
    <details open><form data-password-form>
      ${withCurrent ? '<input name="currentPassword" />' : ''}
      <input name="password" /><input name="confirmPassword" />
      <input name="email" value="a@x.io" />
    </form></details></div>`
  dispose = initSecurityPanel()
}

beforeEach(() => {
  vi.clearAllMocks()
  m.isFormPending.mockReturnValue(false)
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  dispose?.()
  dispose = undefined
  vi.unstubAllGlobals()
})

describe('initSecurityPanel', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initSecurityPanel()).toBeUndefined()
  })

  it('closes a session and reloads on success', async () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    fetchMock.mockResolvedValue({ ok: true })
    setup(true)
    ;(document.querySelector('[data-security-action]') as HTMLElement).click()
    await flush()
    expect(fetchMock).toHaveBeenCalledWith('/api/sessions/1', {
      method: 'DELETE',
    })
    expect(reload).toHaveBeenCalled()
  })

  it.each([
    ['SESSION_NOT_FRESH', 'Sign in again to do this'],
    ['OTHER', 'It did not work. Try again'],
  ])('announces %s', async (code, text) => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ code }) })
    setup(true)
    const button = document.querySelector(
      '[data-security-action]'
    ) as HTMLButtonElement
    button.click()
    await flush()
    expect(m.announce).toHaveBeenCalledWith(text)
    expect(button.disabled).toBe(false)
  })

  it('announces a body that is not JSON as a plain failure', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      json: async () => {
        throw new Error('no')
      },
    })
    setup(true)
    ;(document.querySelector('[data-security-action]') as HTMLElement).click()
    await flush()
    expect(m.announce).toHaveBeenCalledWith('It did not work. Try again')
  })

  it('announces being offline', async () => {
    fetchMock.mockRejectedValue(new Error('net'))
    setup(true)
    ;(document.querySelector('[data-security-action]') as HTMLElement).click()
    await flush()
    expect(m.announce).toHaveBeenCalledWith('You seem to be offline')
  })
})

describe('password form', () => {
  it('asks for the current password first', async () => {
    setup(true)
    await submit()
    expect(m.setFieldError).toHaveBeenCalledWith(
      form(),
      'currentPassword',
      'Enter your current password.'
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('asks for a new password', async () => {
    setup(false)
    await submit()
    expect(m.setFieldError).toHaveBeenCalledWith(
      form(),
      'password',
      'Enter a new password.'
    )
  })

  it('asks the two to match', async () => {
    setup(false)
    field('password').value = 'abc'
    field('confirmPassword').value = 'abd'
    await submit()
    expect(m.setFieldError).toHaveBeenCalledWith(
      form(),
      'confirmPassword',
      'The passwords do not match.'
    )
  })

  it('does not send twice while pending', async () => {
    m.isFormPending.mockReturnValue(true)
    setup(false)
    await submit()
    expect(m.setFormAlert).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends the change and closes the form', async () => {
    fetchMock.mockResolvedValue({ ok: true })
    setup(true)
    field('currentPassword').value = 'old'
    field('password').value = 'new'
    field('confirmPassword').value = 'new'
    await submit()
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/auth/password')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({
      newPassword: 'new',
      currentPassword: 'old',
    })
    expect(m.announce).toHaveBeenCalledWith('Password saved')
    expect(document.querySelector('details')?.hasAttribute('open')).toBe(false)
  })

  it('sets a first password without the current one', async () => {
    fetchMock.mockResolvedValue({ ok: true })
    setup(false)
    field('password').value = 'new'
    field('confirmPassword').value = 'new'
    await submit()
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(JSON.parse(init.body as string)).toEqual({ newPassword: 'new' })
  })

  it.each([
    ['PASSWORD_INCORRECT', 'currentPassword', 'That is not your password.'],
    ['PASSWORD_TOO_WEAK', 'password', 'This password is easy to guess.'],
    [
      'PASSWORD_BREACHED',
      'password',
      'This password was leaked from another site. Choose a different one.',
    ],
  ])('shows %s on its field', async (code, name, message) => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ code }) })
    setup(true)
    field('currentPassword').value = 'old'
    field('password').value = 'new'
    field('confirmPassword').value = 'new'
    await submit()
    expect(m.setFieldError).toHaveBeenCalledWith(form(), name, message)
  })

  it.each([
    ['SESSION_NOT_FRESH', 'Sign out and in again to set a password.'],
    ['WHATEVER', 'We could not save your password. Try again in a moment.'],
  ])('alerts %s', async (code, message) => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ code }) })
    setup(false)
    field('password').value = 'new'
    field('confirmPassword').value = 'new'
    await submit()
    expect(m.setFormAlert).toHaveBeenLastCalledWith(form(), message)
  })

  it('alerts when the network fails', async () => {
    fetchMock.mockRejectedValue(new Error('net'))
    setup(false)
    field('password').value = 'new'
    field('confirmPassword').value = 'new'
    await submit()
    expect(m.setFormAlert).toHaveBeenLastCalledWith(
      form(),
      'We could not save your password. Try again in a moment.'
    )
  })

  it('clears state and updates the meter while typing the password', () => {
    setup(false)
    field('password').dispatchEvent(new Event('input', { bubbles: true }))
    expect(m.clearFieldState).toHaveBeenCalledWith(form(), 'password')
    expect(m.updateMeter).toHaveBeenCalled()
    m.updateMeter.mockClear()
    field('confirmPassword').dispatchEvent(
      new Event('input', { bubbles: true })
    )
    expect(m.updateMeter).not.toHaveBeenCalled()
  })

  it('wires toggles and starts idle', () => {
    setup(false)
    expect(m.initPasswordToggles).toHaveBeenCalledWith(
      form(),
      expect.any(AbortSignal)
    )
    expect(m.setFormPending).toHaveBeenCalledWith(form(), false)
  })
})
