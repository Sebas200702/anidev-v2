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
vi.mock('@components/confirm', () => f)
const m = vi.hoisted(() => ({
  pickers: [] as {
    kind: string
    options: {
      onSave: (pick: object) => void
      onClose: () => void
    }
    open: ReturnType<typeof vi.fn>
  }[],
  saveProfile: vi.fn(),
}))
vi.mock('@user/components/onboarding-profile/picker', () => ({
  createPicker: (options: {
    dialog: HTMLElement
    onSave: (pick: object) => void
    onClose: () => void
  }) => {
    const picker = {
      kind: options.dialog.dataset.imagePicker ?? '',
      options,
      open: vi.fn(),
    }
    m.pickers.push(picker)
    return picker
  },
}))
vi.mock('@user/components/onboarding-profile/requests', () => ({
  saveProfile: m.saveProfile,
}))

import { dismissChangeToasts } from '@settings/utils/change-toast'
import {
  lastToast,
  pressToast,
} from '@settings/__tests__/support/feedback-mocks'
import { initProfilePanel } from '@settings/components/profile-panel/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'

let dispose: (() => void) | undefined
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const text = () => {
  const toast = f.toast.mock.calls.at(-1)?.[0]
  if (!toast) return ''
  const hasReason = toast.kind === 'error' && toast.detail
  return hasReason ? toast.detail : toast.title
}
const picker = (kind: string) => {
  const found = m.pickers.find((item) => item.kind === kind)
  if (!found) throw new Error(kind)
  return found
}
const render = (userId?: string, birthday = '2001-05-14') => {
  document.body.innerHTML = `
    <div data-profile-panel ${userId ? `data-user-id="${userId}"` : ''} data-has-profile="false">
      <img data-profile-image="avatar" src="/a.webp" />
      <button data-edit-image="avatar">edit</button>
      <div data-image-picker="avatar"></div>
      <img data-profile-image="banner" src="/b.webp" />
      <button data-edit-image="banner">edit</button>
      <div data-image-picker="banner"></div>
      <input name="name" value="Aoi" />
      <input name="birthday" type="date" value="${birthday}" />
      <input type="radio" name="gender" value="male" checked />
    </div>`
  dispose = initProfilePanel()
}

beforeEach(() => {
  dismissChangeToasts()
  vi.clearAllMocks()
  m.pickers.length = 0
  m.saveProfile.mockResolvedValue(undefined)
  installMemoryStorage()
})
afterEach(() => dispose?.())

describe('profile pictures', () => {
  it('does nothing on another page', () => {
    document.body.innerHTML = ''
    expect(initProfilePanel()).toBeUndefined()
  })

  it('opens the picker with the current picture', () => {
    render()
    ;(document.querySelector('[data-edit-image=avatar]') as HTMLElement).click()
    expect(picker('avatar').open).toHaveBeenCalledWith({ src: '/a.webp' })
  })

  it('returns the focus to the edit button when the picker closes', () => {
    render()
    const edit = document.querySelector(
      '[data-edit-image=banner]'
    ) as HTMLElement
    picker('banner').options.onClose()
    expect(document.activeElement).toBe(edit)
  })

  it('keeps a visitor picture in this browser', () => {
    render()
    picker('avatar').options.onSave({
      src: '/new.webp',
      key: 'k1',
      thumb: '/t.webp',
    })
    expect(
      (
        document.querySelector(
          '[data-profile-image=avatar]'
        ) as HTMLImageElement
      ).getAttribute('src')
    ).toBe('/t.webp')
    expect(readSetting('site.profile.avatar')).toEqual({
      src: '/new.webp',
      key: 'k1',
    })
    expect(text()).toBe('Profile saved')
  })

  it('shows the picture a visitor chose before', () => {
    writeSetting('site.profile.banner', { src: '/kept.webp' })
    writeSetting('site.profile.avatar', 'not a pick')
    render()
    expect(
      document.querySelector('[data-profile-image=banner]')?.getAttribute('src')
    ).toBe('/kept.webp')
    expect(
      document.querySelector('[data-profile-image=avatar]')?.getAttribute('src')
    ).toBe('/a.webp')
  })

  it('sends a picture of an account with the identity', async () => {
    render('u1')
    const pick = { src: '/new.webp' }
    picker('avatar').options.onSave(pick)
    await flush()
    expect(m.saveProfile).toHaveBeenCalledWith({
      userId: 'u1',
      hasProfile: false,
      identity: { name: 'Aoi', birthday: '2001-05-14', gender: 'male' },
      picks: { avatar: pick },
    })
    expect(text()).toBe('Profile saved')
  })

  it('refuses a picture while the profile is not whole', async () => {
    render('u1', '')
    picker('avatar').options.onSave({ src: '/new.webp' })
    await flush()
    expect(m.saveProfile).not.toHaveBeenCalled()
    expect(text()).toBe('Could not save it')
  })

  it('announces the failure of the account', async () => {
    m.saveProfile.mockResolvedValue('Name is taken')
    render('u1')
    picker('banner').options.onSave({ src: '/x.webp' })
    await flush()
    expect(text()).toBe('Name is taken')
  })

  it('marks an invalid answer of an account', () => {
    render('u1', '')
    const input = document.querySelector('[name=birthday]') as HTMLInputElement
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(m.saveProfile).not.toHaveBeenCalled()
  })

  it('ignores a change of something without a name', () => {
    render()
    document
      .querySelector('[data-profile-panel]')
      ?.dispatchEvent(new Event('change', { bubbles: true }))
    expect(text()).toBe('')
  })

  it('does not store other answers of a visitor', () => {
    render()
    const input = document.querySelector('[name=birthday]') as HTMLInputElement
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(readSetting('site.profile.birthday')).toBeUndefined()
  })

  const src = () =>
    document.querySelector('[data-profile-image=avatar]')?.getAttribute('src')

  it('goes back to the earlier picture when the account refuses', async () => {
    m.saveProfile.mockResolvedValue('Too big')
    render('u1')
    picker('avatar').options.onSave({ src: '/x.webp' })
    await flush()
    expect(src()).toBe('/a.webp')
    expect(lastToast(f).kind).toBe('error')
  })

  it('offers no Undo after an upload of an account', async () => {
    render('u1')
    picker('avatar').options.onSave({ src: 'blob:x', file: new File([], 'a') })
    await flush()
    expect(lastToast(f).action).toBeUndefined()
  })

  it('sends the earlier gallery picture again with Undo', async () => {
    render('u1')
    document
      .querySelector('[data-image-picker=avatar]')
      ?.insertAdjacentHTML(
        'beforeend',
        '<button data-picker-option="character:7" data-src="/a.webp"></button>'
      )
    picker('avatar').options.onSave({ src: '/new.webp', key: 'character:8' })
    await flush()
    await pressToast(f)
    expect(m.saveProfile).toHaveBeenLastCalledWith(
      expect.objectContaining({
        picks: { avatar: { src: '/a.webp', key: 'character:7' } },
      })
    )
    expect(src()).toBe('/a.webp')
  })

  it('brings back the picture of a visitor with Undo', async () => {
    render()
    picker('avatar').options.onSave({ src: '/new.webp', key: 'k1' })
    await pressToast(f)
    expect(src()).toBe('/a.webp')
    expect(readSetting('site.profile.avatar')).toBeUndefined()
  })

  it('keeps a visitor pick without its revision', () => {
    render()
    picker('avatar').options.onSave({ src: '/media/a?r=2', key: 'k1' })
    expect(readSetting('site.profile.avatar')).toEqual({
      src: '/media/a',
      key: 'k1',
    })
  })

  it('finds the stored picture among the stamped gallery options', async () => {
    render('u1')
    document
      .querySelector('[data-profile-image=avatar]')
      ?.setAttribute('src', '/media/old')
    dispose?.()
    dispose = initProfilePanel()
    document
      .querySelector('[data-image-picker=avatar]')
      ?.insertAdjacentHTML(
        'beforeend',
        '<button data-picker-option="character:7" data-src="/media/old?r=2"></button>'
      )
    m.pickers.splice(0, 2)
    picker('avatar').options.onSave({ src: '/new.webp', key: 'character:8' })
    await flush()
    await pressToast(f)
    expect(m.saveProfile).toHaveBeenLastCalledWith(
      expect.objectContaining({
        picks: { avatar: { src: '/media/old', key: 'character:7' } },
      })
    )
  })
})
