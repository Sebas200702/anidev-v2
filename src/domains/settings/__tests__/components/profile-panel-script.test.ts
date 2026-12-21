// @vitest-environment happy-dom
/**
 * The profile page keeps each change as it is made.
 *
 * @module domains/settings/__tests__/components/profile-panel-script
 */
import { initProfilePanel } from '@settings/components/profile-panel/script'
import { readSetting } from '@settings/utils/settings-store'
import { saveProfile } from '@user/components/onboarding-profile/requests'
import { beforeEach, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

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
    </div>
    <p data-settings-saved><span data-settings-saved-text></span></p>`
  initProfilePanel()
}
const type = (name: string, value: string) => {
  const input = document.querySelector<HTMLInputElement>(`[name="${name}"]`)
  if (!input) throw new Error(name)
  input.value = value
  input.dispatchEvent(new Event('change', { bubbles: true }))
}
const text = () =>
  document.querySelector('[data-settings-saved-text]')?.textContent

beforeEach(() => {
  installMemoryStorage()
  vi.mocked(saveProfile).mockClear()
})

it('keeps the name of a visitor in this browser', () => {
  render()
  type('name', '  Sora ')
  expect(readSetting('site.profile.name')).toBe('Sora')
  expect(saveProfile).not.toHaveBeenCalled()
  expect(text()).toBe('Saved')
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
  await vi.waitFor(() => expect(text()).toBe('Saved'))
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
