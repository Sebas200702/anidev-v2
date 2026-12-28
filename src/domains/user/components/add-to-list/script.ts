/**
 * Client controller for the authenticated {@link AddToList} form.
 *
 * @module domains/user/components/add-to-list/script
 * @remarks
 * Plain script, no framework. The label flips optimistically, controls are
 * disabled while the request is in flight, and a failure restores the
 * previous state and shows the API's message in a toast.
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import type { UserListStatus } from '@user/schemas/user-list-schema'
import { removeEntry, saveStatus } from './actions'
import {
  getSubmitLabel,
  isAskingListStatus,
  readChosenListStatus,
  toListStatus,
} from './helpers'
import { hydrateAddToListRoots } from './hydrate'
import { onListPending, onListStatus } from './list-events'

const bindForm = (root: HTMLElement): (() => void) | undefined => {
  const form = root.querySelector<HTMLFormElement>('[data-list-form]')
  const select = root.querySelector<HTMLSelectElement>('[data-list-select]')
  const submit = root.querySelector<HTMLButtonElement>('[data-list-submit]')
  const remove = root.querySelector<HTMLButtonElement>('[data-list-remove]')
  const malId = Number(root.dataset.malId)
  if (!form || !select || !submit || !remove) return
  if (!Number.isInteger(malId)) return

  let hasEntry = root.dataset.hasEntry === 'true'
  // A title not in a list yet starts on the status the viewer chose, or on
  // none when they want to be asked.
  let mustChoose = !hasEntry && isAskingListStatus()
  if (mustChoose) {
    select.value = ''
    submit.disabled = true
  } else if (!hasEntry) select.value = readChosenListStatus() ?? select.value
  let saved: UserListStatus | undefined = hasEntry
    ? toListStatus(select.value)
    : undefined

  const render = (isInList: boolean) => {
    submit.toggleAttribute('data-in-list', isInList)
    const label = submit.querySelector('[data-list-submit-label]') ?? submit
    label.textContent = clientText(getSubmitLabel(isInList))
    // Never hide the focused control: hand focus to the primary button first.
    if (!isInList && document.activeElement === remove) submit.focus()
    remove.hidden = !isInList
  }

  const setPending = (isPending: boolean) => {
    for (const control of [select, remove]) control.disabled = isPending
    submit.disabled = isPending || mustChoose
    root.setAttribute('aria-busy', String(isPending))
  }

  const stopListening = onListStatus(malId, (status) => {
    saved = status
    hasEntry = status !== undefined
    if (status) select.value = status
    root.dataset.hasEntry = String(hasEntry)
    render(hasEntry)
  })

  const stopWaiting = onListPending(malId, setPending)

  const run = async (change: () => Promise<unknown>) => {
    setPending(true)
    try {
      await change()
    } finally {
      setPending(false)
    }
  }

  const onSubmit = (event: SubmitEvent) => {
    event.preventDefault()
    if (mustChoose) return
    const next = toListStatus(select.value)
    void run(() => saveStatus(malId, next, saved))
  }
  const onChoose = () => {
    if (select.value === '') return
    mustChoose = false
    submit.disabled = false
  }
  const onRemove = async () => {
    const answer = await confirmAction({
      anchor: remove,
      title: clientText('Remove from your list?'),
      body: clientText(
        'Its status, score, favorite mark and episode count are removed.'
      ),
      confirmLabel: clientText('Remove'),
      tone: 'default',
    })
    if (answer) await run(() => removeEntry(malId, saved))
  }

  form.addEventListener('submit', onSubmit)
  select.addEventListener('change', onChoose)
  remove.addEventListener('click', onRemove)
  return () => {
    stopListening()
    stopWaiting()
    form.removeEventListener('submit', onSubmit)
    select.removeEventListener('change', onChoose)
    remove.removeEventListener('click', onRemove)
  }
}

/**
 * Wires every add-to-list form currently in the DOM.
 *
 * @returns A disposer; call it before re-initialising on `astro:page-load`
 */
export const initAddToList = (): (() => void) => {
  const roots = document.querySelectorAll<HTMLElement>('[data-add-to-list]')
  const disposers: ((() => void) | undefined)[] = Array.from(roots, bindForm)
  let cancelled = false

  const hydrateRoots = Array.from(
    document.querySelectorAll<HTMLElement>('[data-add-to-list-root]')
  )
  if (hydrateRoots.length > 0) {
    void hydrateAddToListRoots(hydrateRoots, bindForm, () => cancelled).then(
      (hydratedDisposers) => {
        if (cancelled) {
          for (const dispose of hydratedDisposers) dispose()
          return
        }
        disposers.push(...hydratedDisposers)
      }
    )
  }

  return () => {
    cancelled = true
    for (const dispose of disposers) dispose?.()
  }
}
