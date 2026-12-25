// @vitest-environment happy-dom
import {
  choose,
  fire,
  get,
  press,
  submit,
  type,
} from '@shared/__tests__/support/form-events'
import {
  formEnd,
  settle,
  stubFetch,
  stubNavigation,
} from '@shared/__tests__/support/form-page'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initOnboardingTheme } from '@user/components/onboarding-theme/script'
import { DEFAULT_APPEARANCE, THEME_PRESETS } from '@utils/theme'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)
vi.mock('@components/confirm', () => m)

const option = (id = '') => `<label data-theme-option="${id}">
  <input type="radio" name="theme" value="${id}" />
  <i data-theme-swatch></i><b data-theme-name></b></label>`
const modes = (name: string) =>
  ['dark', 'light', 'system']
    .map((mode) => `<input type="radio" name="${name}" value="${mode}" />`)
    .join('')

const render = () => {
  document.body.innerHTML = `
    <form data-onboarding-step data-user-id="u1" data-next="/next">
      <div data-appearance='${JSON.stringify(DEFAULT_APPEARANCE)}'>
        ${modes('mode')}<button type="button" data-theme-edit></button>
        <div data-theme-list>${THEME_PRESETS.map(({ id }) => option(id)).join('')}</div>
        <button type="button" data-theme-create></button>
        <template data-theme-template>${option()}</template>
        <input type="radio" name="accent" value="#ff5c5c" />
        <label data-other-accent><input type="color" data-accent-color /></label>
      </div>
      <div data-theme-editor hidden>
        <h2 data-editor-title tabindex="-1"></h2>
        <input name="theme-name" /><i data-draft-swatch></i>
        <b data-draft-accent></b><input data-draft="accent" />
        <input data-draft="hue" /><input data-draft="intensity" />
        ${modes('preview-mode')}
        <button type="button" data-editor-cancel></button>
        <button type="button" data-editor-save></button>
        <button type="button" data-editor-delete></button>
      </div>${formEnd}</form>`
  return initOnboardingTheme()
}
const getTheme = () => get<HTMLInputElement>('[name="theme"]:checked').value
const save = async () => {
  const fetchMock = stubFetch({})
  stubNavigation()
  submit()
  await settle()
  return JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).appearance
}

beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener: () => {},
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('paints each choice, keeps it over a reload and saves it', async () => {
  render()
  choose('[name="theme"][value="sakura"]')
  choose('[name="accent"]')
  choose('[name="mode"][value="light"]')
  expect(get('#user-theme').textContent).toContain('color-scheme:light')
  render()
  expect(getTheme()).toBe('sakura')
  expect(get<HTMLInputElement>('[name="mode"]:checked').value).toBe('light')
  expect(await save()).toMatchObject({
    mode: 'light',
    themeId: 'sakura',
    accent: '#ff5c5c',
  })
})

it('creates, edits and deletes a theme', async () => {
  render()
  get('[data-theme-create]').click()
  expect(get('[data-theme-editor]').hidden).toBe(false)
  type('[name="theme-name"]', 'Lagoon')
  type('[data-draft="hue"]', '190')
  choose('[name="preview-mode"][value="system"]')
  press('[name="theme-name"]', 'Enter')
  expect(get('[data-theme-editor]').hidden).toBe(true)
  const created = getTheme()
  expect(document.body.textContent).toContain('Lagoon')

  get('[data-theme-edit]').click()
  type('[name="theme-name"]', 'Reef')
  get('[data-editor-save]').click()
  expect(getTheme()).toBe(created)
  expect(document.body.textContent).toContain('Reef')

  get('[data-theme-edit]').click()
  m.confirmAction.mockResolvedValueOnce(null)
  get('[data-editor-delete]').click()
  await settle()
  expect(get('[data-theme-editor]').hidden).toBe(false)
  expect(getTheme()).toBe(created)

  get('[data-editor-delete]').click()
  await settle()
  expect(m.confirmAction).toHaveBeenLastCalledWith(
    expect.objectContaining({
      anchor: get('[data-editor-delete]'),
      title: 'Delete theme?',
      tone: 'default',
    })
  )
  expect(get('[data-theme-editor]').hidden).toBe(true)
  expect(getTheme()).toBe('anidev')
  expect(lastToast(m)).toMatchObject({
    kind: 'removed',
    title: 'Theme deleted',
    detail: 'Reef',
    action: { label: 'Undo' },
  })
  await lastToast(m).action?.run()
  expect(getTheme()).toBe(created)
  expect((await save()).customThemes).toMatchObject([
    { id: created, name: 'Reef', hue: 190 },
  ])
})

it('forgets a draft that was cancelled, and takes any accent', async () => {
  const dispose = render()
  for (const cancel of [
    () => get('[data-editor-cancel]').click(),
    () => press('[name="theme-name"]', 'Escape'),
  ]) {
    get('[data-theme-create]').click()
    cancel()
    expect(getTheme()).toBe('anidev')
  }
  get<HTMLInputElement>('[data-accent-color]').value = '#12ab34'
  fire('[data-accent-color]', 'input')
  expect(get('[data-other-accent]').hasAttribute('data-chosen')).toBe(true)
  expect((await save()).accent).toBe('#12ab34')
  dispose?.()
  document.body.innerHTML = ''
  expect(initOnboardingTheme()).toBeUndefined()
})
