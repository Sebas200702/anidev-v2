/**
 * Wires the mode, theme and accent controls, wherever they are shown.
 *
 * @module domains/user/components/onboarding-theme/controls
 */
import { type Appearance, resolveTheme, type ThemeMode } from '@utils/theme'
import { deleteTheme } from './delete-theme'
import { createEditor } from './editor'
import { pickAccent, pickTheme, saveTheme } from './helpers'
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
  /** `isSilent`: a toast already told this change. */
  onChange: (appearance: Appearance, options: { isSilent: boolean }) => void
}

/** The look chosen so far; `apply` puts another one on the controls. */
export type ThemeControls = (() => Appearance) & {
  apply: (appearance: Appearance) => void
}

/**
 * Wires the controls; the page takes the colours as they are chosen.
 *
 * @returns The chosen look, or `undefined` when there are no controls
 */
export const bindThemeControls = ({
  form,
  signal,
  kept,
  onChange,
}: ThemeControlsOptions): ThemeControls | undefined => {
  const stored = form.querySelector<HTMLElement>('[data-appearance]')
  if (!stored) return
  let appearance: Appearance =
    kept ?? JSON.parse(stored.dataset.appearance ?? '')

  const set = (next: Appearance) => {
    appearance = next
    paintPage(resolveTheme(appearance), appearance.mode)
    paintControls(form, appearance)
  }

  const change = (next: Appearance, isSilent = false) => {
    onChange(next, { isSilent })
    set(next)
  }

  const find = (name: string) =>
    form.querySelector<HTMLElement>(`[data-theme-${name}]`)
  const create = find('create')
  const edit = find('edit')
  let opener: HTMLElement | null = null
  let isDeleting = false
  const openEditor = createEditor({
    form,
    signal,
    onDraft: paintPage,
    onSave: (draft) => {
      appearance = saveTheme(appearance, draft, `c${Date.now().toString(36)}`)
    },
    onDelete: async (id, button) => {
      isDeleting = await deleteTheme({
        id,
        button,
        get: () => appearance,
        set: (next) => {
          appearance = next
        },
        restore: (next) => change(next, true),
      })
      return isDeleting
    },
    onClose: () => {
      change(appearance, isDeleting)
      isDeleting = false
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
  return Object.assign(() => appearance, { apply: set })
}
