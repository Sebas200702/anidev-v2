// @vitest-environment happy-dom
import {
  choose,
  get,
  getAlert,
  getFieldError,
  press,
  submit,
  type,
} from '@shared/__tests__/support/form-events'
import {
  field,
  formEnd,
  settle,
  stubFetch,
  stubNavigation,
} from '@shared/__tests__/support/form-page'
import { createPicker } from '@user/components/onboarding-profile/picker'
import { saveProfile } from '@user/components/onboarding-profile/requests'
import { initOnboardingProfile } from '@user/components/onboarding-profile/script'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const picker = (kind: string, key: string) => `
  <button type="button" data-edit-image="${kind}"></button>
  <img data-profile-image="${kind}" src="/old-${kind}.webp" />
  <div data-image-picker="${kind}" hidden>
    <h2 data-picker-title tabindex="-1"></h2><img data-picker-current />
    <b data-picker-name></b><b data-picker-from></b><b data-picker-error></b>
    <div data-picker-list>
      <button type="button" data-picker-option="upload" data-picker-upload hidden><img /></button>
      <button type="button" data-picker-option="${key}" data-src="/${key}.webp"
        data-name="Frieren" data-from="Sousou"><img src="/thumb.webp" /></button>
    </div>
    <input type="file" data-picker-file />
    <button type="button" data-picker-cancel></button>
    <button type="button" data-picker-save></button></div>`

const render = (hasProfile = false) => {
  document.body.innerHTML = `
    <div data-onboarding-profile data-user-id="u1" data-next="/next"
      data-has-profile="${hasProfile}"><p data-profile-name></p>
      ${picker('avatar', 'character:40')}${picker('banner', 'anime:5:2')}
      <form data-profile-form>${field('name')}${field('birthday')}
        <div data-field="gender"><input type="radio" name="gender" value="female" />
          <p data-field-error></p></div>${formEnd}</form></div>`
  return initOnboardingProfile()
}
const fill = () => {
  type('[name="name"]', 'Hana')
  type('[name="birthday"]', '2001-02-03')
  choose('[name="gender"]')
}
const inPicker = (kind: string, part: string) =>
  get(`[data-image-picker="${kind}"] [data-picker-${part}]`)
const pick = (kind: string, key: string) => {
  get(`[data-edit-image="${kind}"]`).click()
  inPicker(kind, `option="${key}"`).click()
  inPicker(kind, 'save').click()
}
const upload = (file: File) => {
  const input = inPicker('avatar', 'file')
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  input.dispatchEvent(new Event('change'))
}

beforeEach(() => sessionStorage.clear())
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('asks for what is missing', () => {
  const fetchMock = stubFetch({})
  render()
  type('[name="birthday"]', '1800-01-01')
  submit()
  expect(getFieldError('name')).not.toBe('')
  expect(getFieldError('birthday')).not.toBe('')
  expect(fetchMock).not.toHaveBeenCalled()
})

it('saves the answers and images, also after a reload', async () => {
  render()
  fill()
  expect(get('[data-profile-name]').textContent).toBe('Hana')
  pick('avatar', 'character:40')
  pick('banner', 'anime:5:2')
  render()
  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  submit()
  await settle()
  const sent = fetchMock.mock.calls.map(([url, init]) => [init?.method, url])
  expect(sent).toEqual([
    ['POST', '/api/user'],
    ['PUT', '/api/user/u1/avatar/character'],
    ['PUT', '/api/user/u1/banner/anime'],
  ])
  expect(assign).toHaveBeenCalledWith('/next')
  expect(sessionStorage).toHaveLength(0)
})

it('uploads a picture and refuses other files', async () => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo')
  render(true)
  fill()
  get('[data-edit-image="avatar"]').click()
  upload(new File(['x'], 'a.txt', { type: 'text/plain' }))
  expect(inPicker('avatar', 'error').textContent).not.toBe('')
  upload(new File(['x'], 'a.png', { type: 'image/png' }))
  inPicker('avatar', 'option="character:40"').click()
  inPicker('avatar', 'option="upload"').click()
  inPicker('avatar', 'save').click()
  const fetchMock = stubFetch({}, { status: 500 })
  submit()
  await settle()
  expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PATCH')
  expect(fetchMock.mock.calls[1]?.[1]?.body).toBeInstanceOf(FormData)
  expect(getAlert()).toMatch(/picture/)
})

it('keeps the image when the picker is closed', () => {
  render()
  const { src } = get<HTMLImageElement>('[data-profile-image="avatar"]')
  get('[data-edit-image="avatar"]').click()
  press('[data-image-picker="avatar"]', 'Escape')
  expect(get('[data-image-picker="avatar"]').hidden).toBe(true)
  get('[data-edit-image="avatar"]').click()
  inPicker('avatar', 'cancel').click()
  expect(get<HTMLImageElement>('[data-profile-image="avatar"]').src).toBe(src)
})

it('updates a profile created meanwhile, and says when it fails', async () => {
  const dispose = render()
  fill()
  const fetchMock = stubFetch({ status: 409 }, { status: 500 })
  submit()
  await settle()
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(getAlert()).toMatch(/could not save your profile/)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  submit()
  await settle()
  expect(getAlert()).not.toBe('')
  dispose?.()
  document.body.innerHTML = ''
  expect(initOnboardingProfile()).toBeUndefined()
})

it('does not save or submit a keyless pick when saving an unchanged image', async () => {
  render(true)
  fill()
  get('[data-edit-image="avatar"]').click()
  inPicker('avatar', 'save').click()
  expect(
    sessionStorage.getItem(`draft:${window.location.pathname}:u1:images`)
  ).toBeNull()

  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  submit()
  await settle()
  const sent = fetchMock.mock.calls.map(([url, init]) => [init?.method, url])
  expect(sent).toEqual([['PATCH', '/api/user/u1']])
  expect(assign).toHaveBeenCalledWith('/next')
})

it('ignores a stale keyless image pick left in sessionStorage', async () => {
  sessionStorage.setItem(
    `draft:${window.location.pathname}:u1:images`,
    JSON.stringify({ avatar: { src: '/old-avatar.webp' } })
  )
  render(true)
  fill()
  const fetchMock = stubFetch({})
  const assign = stubNavigation()
  submit()
  await settle()
  const sent = fetchMock.mock.calls.map(([url, init]) => [init?.method, url])
  expect(sent).toEqual([['PATCH', '/api/user/u1']])
  expect(assign).toHaveBeenCalledWith('/next')
})

it('skips keyless picks inside saveProfile directly', async () => {
  const fetchMock = stubFetch({})
  const failure = await saveProfile({
    userId: 'u1',
    hasProfile: true,
    identity: { name: 'Hana', birthday: '2001-02-03', gender: 'female' },
    picks: {
      avatar: { src: '/old-avatar.webp' },
      banner: { src: '/old-banner.webp' },
    },
  })
  expect(failure).toBeUndefined()
  expect(
    fetchMock.mock.calls.map(([url, init]) => [init?.method, url])
  ).toEqual([['PATCH', '/api/user/u1']])
})

it('marks the gallery option of a stored picture', () => {
  render()
  const option = inPicker('avatar', 'option="character:40"')
  option.setAttribute('data-src', '/media/c?r=2')
  createPicker({
    dialog: get('[data-image-picker="avatar"]'),
    signal: new AbortController().signal,
    onSave: vi.fn(),
    onClose: vi.fn(),
  }).open({ src: '/media/c' })
  expect(option.getAttribute('aria-pressed')).toBe('true')
})
