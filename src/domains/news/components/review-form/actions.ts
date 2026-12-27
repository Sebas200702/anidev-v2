/**
 * Save, publish and the status actions, with their confirmations.
 *
 * @module domains/news/components/review-form/actions
 */
import { confirmAction } from '@components/confirm'
import { dismissToast, toast, toastAfterReload } from '@components/toaster'
import { readContent } from './content'
import { type Answer, send } from './send'

export type Action =
  'save' | 'publish' | 'unpublish' | 'discard' | 'restore' | 'rewrite'

const ASK: Partial<Record<Action, [string, string, 'default' | 'danger']>> = {
  publish: ['Publish this article?', 'Publish', 'default'],
  unpublish: ['Take this article off the site?', 'Unpublish', 'danger'],
  discard: ['Discard this draft?', 'Discard', 'danger'],
}

const DONE: Record<Action, string> = {
  save: 'Saved',
  publish: 'Published',
  unpublish: 'Unpublished',
  discard: 'Discarded',
  restore: 'Restored',
  rewrite: 'Rewritten',
}

const call = (form: HTMLFormElement, action: Action, extra: object) => {
  const base = `/api/news/review/articles/${form.dataset.article}`
  const { version } = form.dataset
  if (action === 'save') return send('PUT', base, readContent(form))
  const body = action === 'publish' ? readContent(form) : { version }
  return send('POST', `${base}/${action}`, { ...body, ...extra })
}

const finish = (action: Action, answer: Answer) => {
  const isLate = answer.purge === 'failed' || answer.purge === 'skipped'
  const detail = isLate
    ? 'Readers may see the old page for up to 15 minutes.'
    : undefined
  toastAfterReload({
    id: 'review',
    kind: 'success',
    title: DONE[action],
    detail,
  })
  location.reload()
}

/** The confirmation a refusal asks for, as the field that grants it. */
const retryWith = async (answer: Answer, anchor: HTMLElement) => {
  const isWarning = answer.reason === 'confirm-warnings'
  if (!isWarning && answer.reason !== 'confirm-overwrite') return null
  const title = isWarning
    ? `Publish with ${answer.warnings} warnings?`
    : 'Replace the text a person edited?'
  const agreed = await confirmAction({
    anchor,
    title,
    body: answer.message,
    confirmLabel: isWarning ? 'Publish anyway' : 'Replace it',
  })
  if (agreed !== 'confirm') return 'declined'
  return isWarning ? { confirmWarnings: true } : { overwrite: true }
}

export const run = async (
  form: HTMLFormElement,
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
): Promise<boolean> => {
  const lost = action !== 'save' && action !== 'publish' && isDirty
  const ask = ASK[action] ?? (lost ? ['Continue?', 'Continue'] : null)
  if (ask) {
    const [title, confirmLabel, tone] = ask
    const body = lost ? 'Your unsaved changes will be lost.' : undefined
    const options = { anchor, title, body, confirmLabel, tone }
    if ((await confirmAction(options)) !== 'confirm') return false
  }
  toast({ id: 'review', kind: 'working', title: 'Working…' })
  let answer = await call(form, action, {})
  const extra = answer.ok ? null : await retryWith(answer, anchor)
  if (extra === 'declined') {
    dismissToast('review')
    return false
  }
  if (extra) answer = await call(form, action, extra)
  if (answer.ok) {
    finish(action, answer)
    return true
  }
  toast({ id: 'review', kind: 'error', title: answer.message ?? 'Failed' })
  const alert = form.querySelector<HTMLElement>('[data-review-error]')
  if (alert) {
    alert.textContent = answer.message ?? 'Failed'
    alert.hidden = false
  }
  return false
}
