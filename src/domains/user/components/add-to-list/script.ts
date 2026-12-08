/**
 * Client controller for the authenticated {@link AddToList} form.
 *
 * @module domains/user/components/add-to-list/script
 * @remarks
 * Plain script, no framework. The label flips optimistically, controls are
 * disabled while the request is in flight, and a failure restores the
 * previous state and announces the API's message in the live region.
 */
import { LIST_MESSAGES } from './constants'
import { getSubmitLabel, submitListChange, toListStatus } from './helpers'
import type { ListAction, ListFetcher } from './types'

const browserFetch: ListFetcher = (url, init) => fetch(url, init)

const bindForm = (root: HTMLElement): (() => void) | undefined => {
  const form = root.querySelector<HTMLFormElement>('[data-list-form]')
  const select = root.querySelector<HTMLSelectElement>('[data-list-select]')
  const submit = root.querySelector<HTMLButtonElement>('[data-list-submit]')
  const remove = root.querySelector<HTMLButtonElement>('[data-list-remove]')
  const status = root.querySelector<HTMLElement>('[data-list-message]')
  const malId = Number(root.dataset.malId)
  if (!form || !select || !submit || !remove || !status) return
  if (!Number.isInteger(malId)) return

  let hasEntry = root.dataset.hasEntry === 'true'

  const render = (isInList: boolean) => {
    submit.toggleAttribute('data-in-list', isInList)
    const label = submit.querySelector('[data-list-submit-label]') ?? submit
    label.textContent = getSubmitLabel(isInList)
    // Never hide the focused control: hand focus to the primary button first.
    if (!isInList && document.activeElement === remove) submit.focus()
    remove.hidden = !isInList
  }

  const setPending = (isPending: boolean) => {
    for (const control of [select, submit, remove]) {
      control.disabled = isPending
    }
    root.setAttribute('aria-busy', String(isPending))
  }

  const run = async (action: ListAction) => {
    const previous = hasEntry
    const optimistic = action === 'save'
    render(optimistic)
    status.textContent = LIST_MESSAGES.pending
    setPending(true)
    const result = await submitListChange(
      browserFetch,
      action,
      malId,
      toListStatus(select.value)
    )
    setPending(false)
    hasEntry = result.ok ? optimistic : previous
    root.dataset.hasEntry = String(hasEntry)
    render(hasEntry)
    status.textContent = result.message
  }

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    void run('save')
  }
  const onRemove = () => void run('remove')

  form.addEventListener('submit', onSubmit)
  remove.addEventListener('click', onRemove)
  return () => {
    form.removeEventListener('submit', onSubmit)
    remove.removeEventListener('click', onRemove)
  }
}

const bindSignIn = (root: HTMLElement): (() => void) | undefined => {
  const trigger = root.querySelector<HTMLButtonElement>(
    '[data-sign-in-trigger]'
  )
  const note = root.querySelector<HTMLElement>('[data-sign-in-note]')
  if (!trigger || !note) return

  // Isolated on purpose: when a login page exists, swap this for a redirect.
  const onClick = () => {
    note.textContent = LIST_MESSAGES.signIn
    trigger.setAttribute('aria-expanded', 'true')
  }
  trigger.addEventListener('click', onClick)
  return () => trigger.removeEventListener('click', onClick)
}

/**
 * Wires every add-to-list control currently in the DOM.
 *
 * @returns A disposer; call it before re-initialising on `astro:page-load`
 */
export const initAddToList = (): (() => void) => {
  const roots = document.querySelectorAll<HTMLElement>('[data-add-to-list]')
  const disposers = Array.from(roots, (root) =>
    root.dataset.addToList === 'anonymous' ? bindSignIn(root) : bindForm(root)
  )
  return () => {
    for (const dispose of disposers) dispose?.()
  }
}
