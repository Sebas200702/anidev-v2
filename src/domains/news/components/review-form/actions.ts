/**
 * The actions of the queue and of the edit page, with their confirmations.
 * The element carries what they act on: `data-article`, `data-version` and,
 * in the queue, `data-shown`.
 *
 * @module domains/news/components/review-form/actions
 */
import { confirmAction } from '@components/confirm'
import { dismissToast, toast, toastAfterReload } from '@components/toaster'
import { readContent } from './content'
import { type Answer, send } from './send'

export type Action = 'save' | 'publish' | 'unpublish' | 'discard' | 'rewrite'

const ASK: Partial<Record<Action, [string, string, 'default' | 'danger']>> = {
  publish: ['Publish this article?', 'Publish', 'default'],
  unpublish: ['Take this article off the site?', 'Unpublish', 'danger'],
}

const DONE: Record<Action, string> = {
  save: 'Saved',
  publish: 'Published',
  unpublish: 'Unpublished',
  discard: 'Discarded',
  rewrite: 'Rewritten',
}

const call = (target: HTMLElement, action: Action, extra: object) => {
  const { article, version, shown } = target.dataset
  const base = `/api/news/review/articles/${article}`
  if (action === 'save') {
    const content = readContent(target as HTMLFormElement)
    return send('PUT', base, { ...content, ...extra })
  }
  const body = action === 'publish' ? { version, shown } : { version }
  return send('POST', `${base}/${action}`, { ...body, ...extra })
}

/** Discarding is undone from the toast, so it asks nothing. */
const offerUndo = (target: HTMLElement) => {
  target.remove()
  const { article } = target.dataset
  const restore = async () => {
    const base = `/api/news/review/articles/${article}`
    const saved = await send('POST', `${base}/restore`, {
      version: target.dataset.version,
    })
    if (saved.ok) return location.reload()
    toast({ id: 'review', kind: 'error', title: saved.message ?? 'Failed' })
  }
  toast({
    id: 'review',
    kind: 'removed',
    title: 'Discarded',
    action: { label: 'Undo', run: () => void restore() },
  })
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
const retryWith = async (
  action: Action,
  answer: Answer,
  anchor: HTMLElement
) => {
  const verb = action === 'save' ? 'Save' : 'Publish'
  const isWarning = answer.reason === 'confirm-warnings'
  if (!isWarning && answer.reason !== 'confirm-overwrite') return null
  const title = isWarning
    ? `${verb} with ${answer.warnings} warnings?`
    : 'Replace the text a person edited?'
  const agreed = await confirmAction({
    anchor,
    title,
    body: answer.message,
    confirmLabel: isWarning ? `${verb} anyway` : 'Replace it',
  })
  if (agreed !== 'confirm') return 'declined'
  return isWarning ? { confirmWarnings: true } : { overwrite: true }
}

/** @returns `false` when the editor does not go on. */
const agrees = async (
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
) => {
  const lost = action === 'rewrite' && isDirty
  const ask = ASK[action] ?? (lost ? ['Continue?', 'Continue'] : null)
  if (!ask) return true
  const [title, confirmLabel, tone] = ask
  const body = lost ? 'Your unsaved changes will be lost.' : undefined
  const options = { anchor, title, body, confirmLabel, tone }
  return (await confirmAction(options)) === 'confirm'
}

export const run = async (
  target: HTMLElement,
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
): Promise<boolean> => {
  if (!(await agrees(action, anchor, isDirty))) return false
  toast({ id: 'review', kind: 'working', title: 'Working…' })
  let answer = await call(target, action, {})
  const extra = answer.ok ? null : await retryWith(action, answer, anchor)
  if (extra === 'declined') {
    dismissToast('review')
    return false
  }
  if (extra) answer = await call(target, action, extra)
  if (answer.ok) {
    if (action === 'discard') offerUndo(target)
    else finish(action, answer)
    return true
  }
  toast({ id: 'review', kind: 'error', title: answer.message ?? 'Failed' })
  const alert = target.querySelector<HTMLElement>('[data-review-error]')
  if (alert) {
    alert.textContent = answer.message ?? 'Failed'
    alert.hidden = false
  }
  return false
}
