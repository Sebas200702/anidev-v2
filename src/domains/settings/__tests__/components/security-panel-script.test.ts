// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const f = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => f)
vi.mock('@components/confirm', () => f)
const m = vi.hoisted(() => ({
  setFormAlert: vi.fn(),
  setFormPending: vi.fn(),
  isFormPending: vi.fn(() => false),
  setFieldError: vi.fn(),
  clearFieldState: vi.fn(),
  initPasswordToggles: vi.fn(),
  updateMeter: vi.fn(),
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

import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initSecurityPanel } from '@settings/components/security-panel/script'

const fetchMock = vi.fn()
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
let dispose: (() => void) | undefined

const form = () =>
  document.querySelector('[data-password-form]') as HTMLFormElement
const field = (name: string) =>
  document.querySelector(`[name=${name}]`) as HTMLInputElement
const submit = async () => {
  form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  await flush()
}
const setup = (withCurrent: boolean) => {
  document.body.innerHTML = `<div data-security-panel>
    <button data-security-action="/api/auth/sessions/1" data-security-name="Firefox">Close</button>
    <button data-security-action="/api/auth/sessions">All</button>
    <button data-security-action="/api/auth/link/google" data-security-name="Google">Unlink</button>
    <form data-security-link="Google"></form>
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

  const press = async (url: string) => {
    ;(
      document.querySelector(`[data-security-action="${url}"]`) as HTMLElement
    ).click()
    await flush()
  }

  it.each([
    [
      '/api/auth/sessions/1',
      'Sign out of this device?',
      'danger',
      'Signed out of that device',
    ],
    [
      '/api/auth/sessions',
      'Sign out everywhere else?',
      'danger',
      'Signed out of the other devices',
    ],
    ['/api/auth/link/google', 'Unlink Google?', 'default', 'Google unlinked'],
  ])(
    'asks, acts and says so after the reload (%s)',
    async (url, title, tone, done) => {
      const reload = vi.fn()
      vi.stubGlobal('location', { reload, search: '' })
      fetchMock.mockResolvedValue({ ok: true })
      setup(true)
      await press(url)
      expect(f.confirmAction).toHaveBeenCalledWith(
        expect.objectContaining({ title, tone })
      )
      expect(fetchMock).toHaveBeenCalledWith(url, { method: 'DELETE' })
      expect(f.toastAfterReload).toHaveBeenCalledWith(
        expect.objectContaining({ kind: 'success', title: done })
      )
      expect(reload).toHaveBeenCalled()
    }
  )

  it('does nothing when the question is cancelled', async () => {
    f.confirmAction.mockResolvedValueOnce(null)
    setup(true)
    await press('/api/auth/sessions')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each([
    ['SESSION_NOT_FRESH', 'Sign in again to do this'],
    ['OTHER', 'It did not work. Try again'],
  ])('says %s', async (code, detail) => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({ code }) })
    setup(true)
    await press('/api/auth/link/google')
    expect(lastToast(f)).toMatchObject({
      kind: 'error',
      title: 'Could not unlink Google',
      detail,
    })
    expect(
      (
        document.querySelector(
          '[data-security-action="/api/auth/link/google"]'
        ) as HTMLButtonElement
      ).disabled
    ).toBe(false)
  })

  it('says being offline', async () => {
    fetchMock.mockRejectedValue(new Error('net'))
    setup(true)
    await press('/api/auth/sessions/1')
    expect(lastToast(f)).toMatchObject({
      title: 'Could not sign out',
      detail: 'You seem to be offline',
    })
  })
})

describe('a link that came back with an error', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    sessionStorage.clear()
  })

  it('says it once and cleans the address', () => {
    window.history.replaceState(
      null,
      '',
      '/preferences/security?error=ACCOUNT_EXISTS_USE_PASSWORD&a=1'
    )
    setup(true)
    expect(lastToast(f)).toMatchObject({
      kind: 'error',
      title: 'Could not link your account',
      detail:
        'This email already has an account. Sign in the way you did before.',
    })
    expect(window.location.search).toBe('?a=1')
    f.toast.mockClear()
    dispose?.()
    setup(true)
    expect(f.toast).not.toHaveBeenCalled()
  })

  it('names the provider that was asked for', () => {
    setup(true)
    document
      .querySelector('[data-security-link]')
      ?.dispatchEvent(new Event('submit', { bubbles: true }))
    dispose?.()
    window.history.replaceState(null, '', '/preferences/security?error=x')
    setup(true)
    expect(lastToast(f).title).toBe('Could not link Google')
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
    expect(lastToast(f)).toMatchObject({ title: 'Password saved' })
    expect(lastToast(f).action).toBeUndefined()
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
