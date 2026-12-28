/**
 * Draws the chosen look: the page colours and the state of the controls.
 *
 * @module domains/user/components/onboarding-theme/paint
 */
import { clientText } from '@shared/i18n/translate/client'
import {
  type Appearance,
  buildThemeCss,
  type ColorScheme,
  MAX_CUSTOM_THEMES,
  resolveTheme,
  type Theme,
  THEME_ACCENTS,
  THEME_PRESETS,
  type ThemeColors,
  type ThemeMode,
} from '@utils/theme'
import { getThemeSwatch } from './helpers'

/** Same element the layout writes for a stored look. */
const STYLE_ID = 'user-theme'

/** Puts colours on the whole page. */
export const paintPage = (colors: ThemeColors, mode: ThemeMode) => {
  let style = document.getElementById(STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.append(style)
  }
  style.textContent = buildThemeCss(colors, mode)
}

const getScheme = (mode: ThemeMode): ColorScheme => {
  if (mode === 'hour') {
    return document.documentElement.dataset.daytime === 'day' ? 'light' : 'dark'
  }
  if (mode !== 'system') return mode
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

const syncOptions = (form: HTMLElement, themes: readonly Theme[]) => {
  const list = form.querySelector('[data-theme-list]')
  const template = form.querySelector<HTMLTemplateElement>(
    '[data-theme-template]'
  )
  if (!list || !template) return []
  const current = new Map(
    [...list.querySelectorAll<HTMLElement>('[data-theme-option]')].map(
      (option) => [option.dataset.themeOption, option]
    )
  )
  const options = themes.map(({ id, name }) => {
    const option =
      current.get(id) ??
      (template.content.cloneNode(true) as DocumentFragment).querySelector(
        'label'
      )
    if (!option) return null
    option.dataset.themeOption = id
    option.querySelector('input')?.setAttribute('value', id)
    const label = option.querySelector('[data-theme-name]')
    if (label) label.textContent = clientText(name)
    return option
  })
  const kept = new Set(options)
  for (const option of current.values()) if (!kept.has(option)) option.remove()
  // The button that makes a new theme closes the list, so new ones go before it.
  const create = list.querySelector('[data-theme-create]')
  for (const option of options) {
    if (!option || option.parentElement) continue
    if (create) create.before(option)
    else list.append(option)
  }
  return options
}

/** Updates every control of the step from the chosen look. */
export const paintControls = (form: HTMLElement, appearance: Appearance) => {
  const theme = resolveTheme(appearance)
  const scheme = getScheme(appearance.mode)
  const themes = [...THEME_PRESETS, ...appearance.customThemes]
  for (const [index, option] of syncOptions(form, themes).entries()) {
    const item = themes[index]
    const input = option?.querySelector('input')
    const swatch = option?.querySelector<HTMLElement>('[data-theme-swatch]')
    if (!item || !input || !swatch) continue
    input.checked = item.id === theme.id
    swatch.style.background =
      swatch.dataset.solid === undefined
        ? getThemeSwatch(item, scheme)
        : item.accent
  }

  for (const input of form.querySelectorAll<HTMLInputElement>(
    '[name="accent"]'
  )) {
    input.checked = input.value === theme.accent
  }
  for (const input of form.querySelectorAll<HTMLInputElement>(
    '[name="mode"]'
  )) {
    input.checked = input.value === appearance.mode
  }
  const isOther = !THEME_ACCENTS.some(({ color }) => color === theme.accent)
  form
    .querySelector('[data-other-accent]')
    ?.toggleAttribute('data-chosen', isOther)
  const color = form.querySelector<HTMLInputElement>('[data-accent-color]')
  if (color) color.value = theme.accent

  const isPreset = THEME_PRESETS.some(({ id }) => id === theme.id)
  form.querySelector('[data-theme-edit]')?.toggleAttribute('hidden', isPreset)
  form
    .querySelector('[data-theme-create]')
    ?.toggleAttribute(
      'hidden',
      appearance.customThemes.length >= MAX_CUSTOM_THEMES
    )
}
