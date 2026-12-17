/**
 * Keeps what was answered in a form when the page is reloaded.
 *
 * @module shared/utils/form-draft/util
 * @remarks
 * Drafts live in `sessionStorage`: one per page and account, gone with the
 * tab. Passwords and files are never stored.
 */

/** Never written: secrets, and files that cannot be. */
const UNSAVED_TYPES = new Set(['password', 'file', 'hidden'])

/** Name and value of every answered field. */
type Answers = [name: string, value: string][]

export interface Draft<T> {
  read: () => T | undefined
  write: (value: T) => void
  clear: () => void
}

/**
 * Draft of the current page.
 *
 * @param owner - Account it belongs to, so nobody else on the tab gets it
 */
export const createDraft = <T>(owner = ''): Draft<T> => {
  const key = `draft:${window.location.pathname}:${owner}`
  return {
    read: () => {
      try {
        const stored = sessionStorage.getItem(key)
        return stored === null ? undefined : (JSON.parse(stored) as T)
      } catch {
        return undefined
      }
    },
    // Storage may be full or blocked: the form works without a draft.
    write: (value) => {
      try {
        sessionStorage.setItem(key, JSON.stringify(value))
      } catch {}
    },
    clear: () => {
      try {
        sessionStorage.removeItem(key)
      } catch {}
    },
  }
}

const getInputs = (form: HTMLFormElement) =>
  [...form.querySelectorAll<HTMLInputElement>('input[name]')].filter(
    (input) =>
      !UNSAVED_TYPES.has(input.type) && !input.hasAttribute('data-no-draft')
  )

const isChoice = ({ type }: HTMLInputElement) =>
  type === 'checkbox' || type === 'radio'

const readAnswers = (form: HTMLFormElement): Answers =>
  getInputs(form)
    .filter((input) => (isChoice(input) ? input.checked : input.value !== ''))
    .map(({ name, value }) => [name, value])

const restore = (form: HTMLFormElement, answers: Answers) => {
  for (const input of getInputs(form)) {
    const values = answers
      .filter(([name]) => name === input.name)
      .map(([, value]) => value)
    if (isChoice(input)) input.checked = values.includes(input.value)
    else if (values[0] !== undefined) {
      input.value = values[0]
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
  form.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * Restores the fields of a form and keeps them from then on. Call it after
 * the form's own listeners are in place: they see every restored field.
 *
 * @returns The draft, to clear once the form is saved
 */
export const keepFormDraft = (
  form: HTMLFormElement,
  signal: AbortSignal,
  owner?: string
): Draft<Answers> => {
  const draft = createDraft<Answers>(owner)
  const answers = draft.read()
  if (answers) restore(form, answers)
  const save = () => draft.write(readAnswers(form))
  form.addEventListener('input', save, { signal })
  form.addEventListener('change', save, { signal })
  return draft
}
