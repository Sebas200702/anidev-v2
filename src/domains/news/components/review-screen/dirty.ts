/**
 * Unsaved changes: what the bar shows, and the question before leaving.
 *
 * @module domains/news/components/review-screen/dirty
 */
import { confirmAction } from '@components/confirm'

export const state = { isDirty: false }

export const setDirty = (form: HTMLElement, isDirty: boolean) => {
  state.isDirty = isDirty
  const show = (selector: string, visible: boolean) => {
    const element = form.querySelector<HTMLElement>(selector)
    if (element) element.hidden = !visible
  }
  show('[data-action="save"]', isDirty)
  show('[data-unsaved]', isDirty)
  const publish = form.querySelector<HTMLButtonElement>(
    '[data-action="publish"]'
  )
  if (publish) publish.disabled = isDirty
  // It reads what is stored: save first.
  const check = form.querySelector<HTMLButtonElement>('[data-action="check"]')
  if (check) check.disabled = isDirty
}

/** @returns `true` when there is nothing to lose, or the editor agreed. */
export const mayLeave = async (anchor: HTMLElement) => {
  if (!state.isDirty) return true
  const answer = await confirmAction({
    anchor,
    title: 'Leave without saving?',
    body: 'Your unsaved changes will be lost.',
    confirmLabel: 'Leave',
  })
  if (answer !== 'confirm') return false
  state.isDirty = false
  return true
}
