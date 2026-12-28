/**
 * Client controller of the theme editor.
 *
 * @module domains/user/components/onboarding-theme/editor
 */
import { clientText } from '@shared/i18n/translate/client'
import type { Theme, ThemeMode } from '@utils/theme'

interface EditorOptions {
  form: HTMLFormElement
  signal: AbortSignal
  /** Runs while the draft changes, to show it on the page. */
  onDraft: (draft: Theme, mode: ThemeMode) => void
  onSave: (draft: Theme) => void
  /** Asks first; the editor stays open when it resolves `false`. */
  onDelete: (id: string, button: HTMLElement) => Promise<boolean>
  /** Runs after it closes, whatever was decided. */
  onClose: () => void
}

/**
 * Wires the editor.
 *
 * @returns A function that opens it with a theme (one without id is new)
 * and the mode to see it in
 */
export const createEditor = ({
  form,
  signal,
  onDraft,
  onSave,
  onDelete,
  onClose,
}: EditorOptions): ((theme: Theme, mode: ThemeMode) => void) => {
  const editor = form.querySelector<HTMLElement>('[data-theme-editor]')
  const find = <T extends HTMLElement>(selector: string) =>
    editor?.querySelector<T>(selector)
  const name = find<HTMLInputElement>('[name="theme-name"]')
  const title = find('[data-editor-title]')
  const remove = find('[data-editor-delete]')
  const read = (field: string) =>
    find<HTMLInputElement>(`[data-draft="${field}"]`)
  const [accent, hue, intensity] = ['accent', 'hue', 'intensity'].map(read)
  const modes = [
    ...(editor?.querySelectorAll<HTMLInputElement>('[name="preview-mode"]') ??
      []),
  ]
  let id = ''

  const getDraft = (): Theme => ({
    id,
    name: name?.value ?? '',
    hue: Number(hue?.value),
    intensity: Number(intensity?.value),
    accent: accent?.value ?? '',
  })

  const show = () => {
    const draft = getDraft()
    const swatch = find('[data-draft-swatch]')
    if (swatch) swatch.style.background = draft.accent
    const code = find('[data-draft-accent]')
    if (code) code.textContent = draft.accent
    editor?.style.setProperty('--draft-hue', String(draft.hue))
    const mode = modes.find(({ checked }) => checked)?.value ?? 'dark'
    onDraft(draft, mode as ThemeMode)
  }

  const close = () => {
    if (editor) editor.hidden = true
    delete form.dataset.editing
    onClose()
  }
  const save = () => {
    onSave(getDraft())
    close()
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') close()
    // Enter in the name would send the whole step.
    if (event.key === 'Enter' && event.target === name) {
      event.preventDefault()
      save()
    }
  }

  editor?.addEventListener('input', show, { signal })
  editor?.addEventListener('keydown', onKeydown, { signal })
  find('[data-editor-cancel]')?.addEventListener('click', close, { signal })
  find('[data-editor-save]')?.addEventListener('click', save, { signal })
  remove?.addEventListener(
    'click',
    async () => {
      if (await onDelete(id, remove)) close()
    },
    { signal }
  )

  return (theme, mode) => {
    if (!editor || !name || !accent || !hue || !intensity) return
    id = theme.id
    name.value = theme.name
    accent.value = theme.accent
    hue.value = String(theme.hue)
    intensity.value = String(theme.intensity)
    for (const input of modes) input.checked = input.value === mode
    if (title)
      title.textContent = id
        ? clientText('Edit theme')
        : clientText('Create a theme')
    if (remove) remove.hidden = !id
    form.dataset.editing = ''
    editor.hidden = false
    show()
    title?.focus({ preventScroll: true })
    title?.scrollIntoView({ block: 'nearest' })
  }
}
