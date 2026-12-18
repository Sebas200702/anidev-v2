/**
 * Wires the mode, theme and accent controls, wherever they are shown.
 *
 * @module domains/user/components/onboarding-theme/controls
 */
import { type Appearance, resolveTheme, type ThemeMode } from '@utils/theme'
import { createEditor } from './editor'
import { pickAccent, pickTheme, removeTheme, saveTheme } from './helpers'
import { paintControls, paintPage } from './paint'

/** A new theme starts from the current one, with some colour to see. */
const NEW_INTENSITY = 40

/** The look with what is checked on the page, when it is not the stored one. */
const readChoices = (form: HTMLElement, stored: Appearance): Appearance => {
  const read = (name: string) =>
    form.querySelector<HTMLInputElement>(`[name="${name}"]:checked`)?.value
  const current = resolveTheme(stored)
  const mode = (read('mode') ?? stored.mode) as ThemeMode
  const themeId = read('theme') ?? current.id
  const accent = read('accent') ?? current.accent
  let next: Appearance = { ...stored, mode }
  if (themeId !== current.id) next = pickTheme(next, themeId)
  return accent === current.accent ? next : pickAccent(next, accent)
}

interface ThemeControlsOptions {
  form: HTMLFormElement
  signal: AbortSignal
  /** Look to start from in place of the one in the markup. */
  kept?: Appearance
  onChange: (appearance: Appearance) => void
}

/**
 * Wires the controls; the page takes the colours as they are chosen.
 *
 * @returns A function that gives the look chosen so far
 */
export const bindThemeControls = ({
  form,
  signal,
  kept,
  onChange,
}: ThemeControlsOptions): (() => Appearance) | undefined => {
  const stored = form.querySelector<HTMLElement>('[data-appearance]')
  if (!stored) return
  let appearance: Appearance =
    kept ?? JSON.parse(stored.dataset.appearance ?? '')

  const set = (next: Appearance) => {
    appearance = next
    paintPage(resolveTheme(appearance), appearance.mode)
    paintControls(form, appearance)
  }

  const change = (next: Appearance) => {
    onChange(next)
    set(next)
  }

  const find = (name: string) =>
    form.querySelector<HTMLElement>(`[data-theme-${name}]`)
  const create = find('create')
  const edit = find('edit')
  let opener: HTMLElement | null = null
  const openEditor = createEditor({
    form,
    signal,
    onDraft: paintPage,
    onSave: (draft) => {
      appearance = saveTheme(appearance, draft, `c${Date.now().toString(36)}`)
    },
    onDelete: (id) => {
      appearance = removeTheme(appearance, id)
    },
    onClose: () => {
      change(appearance)
      const target = opener?.hidden ? create : opener
      target?.focus({ preventScroll: true })
    },
  })

  const onInput = (event: Event) => {
    const input = event.target as HTMLInputElement
    if (input.name === 'mode') {
      change({ ...appearance, mode: input.value as ThemeMode })
    } else if (input.name === 'theme') {
      change(pickTheme(appearance, input.value))
    } else if (input.name === 'accent' || 'accentColor' in input.dataset) {
      change(pickAccent(appearance, input.value))
    }
  }

  stored.addEventListener('input', onInput, { signal })
  const onCreate = () => {
    opener = create
    const theme = resolveTheme(appearance)
    const intensity = theme.intensity || NEW_INTENSITY
    openEditor({ ...theme, id: '', name: '', intensity }, appearance.mode)
  }
  create?.addEventListener('click', onCreate, { signal })
  const onEdit = () => {
    opener = edit
    openEditor(resolveTheme(appearance), appearance.mode)
  }
  edit?.addEventListener('click', onEdit, { signal })
  matchMedia('(prefers-color-scheme: light)').addEventListener(
    'change',
    () => paintControls(form, appearance),
    { signal }
  )
  // Something may have been chosen before this script was ready.
  set(kept ?? readChoices(form, appearance))
  return () => appearance
}
