// @vitest-environment happy-dom
/**
 * The profile page keeps each change as it is made.
 *
 * @module domains/settings/__tests__/components/profile-panel-script
 */
import { dismissChangeToasts } from '@settings/utils/change-toast'
import {
  lastToast,
  pressToast,
} from '@settings/__tests__/support/feedback-mocks'
import { initProfilePanel } from '@settings/components/profile-panel/script'
import { readSetting } from '@settings/utils/settings-store'
import { saveProfile } from '@user/components/onboarding-profile/requests'
import { beforeEach, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)
vi.mock('@user/components/onboarding-profile/requests', () => ({
  saveProfile: vi.fn().mockResolvedValue(undefined),
}))

const render = (userId?: string) => {
  document.body.innerHTML = `
    <div data-profile-panel ${userId ? `data-user-id="${userId}"` : ''} data-has-profile="true">
      <img data-profile-image="avatar" src="/a.webp" />
      <img data-profile-image="banner" src="/b.webp" />
      <input name="name" value="Aoi" />
      <input name="birthday" type="date" value="2001-05-14" />
      <input type="radio" name="gender" value="male" checked />
    </div>`
  initProfilePanel()
}
const type = (name: string, value: string) => {
  const input = document.querySelector<HTMLInputElement>(`[name="${name}"]`)
  if (!input) throw new Error(name)
  input.value = value
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
const text = () => {
  const toast = m.toast.mock.calls.at(-1)?.[0]
  if (!toast) return ''
  const hasReason = toast.kind === 'error' && toast.detail
  return hasReason ? toast.detail : toast.title
}

beforeEach(() => {
  dismissChangeToasts()
  installMemoryStorage()
  vi.mocked(saveProfile).mockClear()
  m.toast.mockClear()
})

it('keeps the name of a visitor in this browser', () => {
  render()
  type('name', '  Sora ')
  expect(readSetting('site.profile.name')).toBe('Sora')
  expect(saveProfile).not.toHaveBeenCalled()
  expect(text()).toBe('Profile saved')
})

it('shows the name a visitor chose before', () => {
  localStorage.setItem(
    'anidev:settings',
    JSON.stringify({ profile: { name: 'Sora' } })
  )
  render()
  expect(document.querySelector<HTMLInputElement>('[name="name"]')?.value).toBe(
    'Sora'
  )
})

it('saves the whole profile of an account when an answer changes', async () => {
  render('user-1')
  type('name', 'Sora')
  expect(saveProfile).toHaveBeenCalledWith({
    userId: 'user-1',
    hasProfile: true,
    identity: { name: 'Sora', birthday: '2001-05-14', gender: 'male' },
    picks: {},
  })
  await vi.waitFor(() => expect(text()).toBe('Profile saved'))
})

it('waits while an answer is missing', () => {
  render('user-1')
  type('name', '  ')
  expect(saveProfile).not.toHaveBeenCalled()
  expect(
    document.querySelector('[name="name"]')?.getAttribute('aria-invalid')
  ).toBe('true')
})

it('says what went wrong when the account refuses it', async () => {
  vi.mocked(saveProfile).mockResolvedValueOnce(
    'We could not save your profile.'
  )
  render('user-1')
  type('name', 'Sora')
  await vi.waitFor(() => expect(text()).toBe('We could not save your profile.'))
})

it('brings the earlier answers back with Undo', async () => {
  render('user-1')
  type('name', 'Sora')
  await vi.waitFor(() => expect(text()).toBe('Profile saved'))
  await pressToast(m)
  expect(saveProfile).toHaveBeenLastCalledWith(
    expect.objectContaining({
      identity: { name: 'Aoi', birthday: '2001-05-14', gender: 'male' },
    })
  )
  expect(document.querySelector<HTMLInputElement>('[name="name"]')?.value).toBe(
    'Aoi'
  )
})

it('forgets the name of a visitor with Undo', async () => {
  render()
  type('name', 'Sora')
  expect(lastToast(m).action?.label).toBe('Undo')
  await pressToast(m)
  expect(readSetting('site.profile.name')).toBeUndefined()
  expect(document.querySelector<HTMLInputElement>('[name="name"]')?.value).toBe(
    'Aoi'
  )
})
