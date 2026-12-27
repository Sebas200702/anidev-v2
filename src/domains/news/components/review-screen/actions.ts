/**
 * The actions of the action bar, with their confirmations. The form carries
 * what they act on: `data-article`, `data-version`, `data-shown`.
 *
 * @module domains/news/components/review-screen/actions
 */
import { confirmAction } from '@components/confirm'
import { dismissToast, toast } from '@components/toaster'
import { readContent } from './content'
import { done } from './done'
import { type Answer, send } from './send'

export type Action =
  'save' | 'publish' | 'unpublish' | 'discard' | 'restore' | 'rewrite'

const call = (form: HTMLElement, action: Action, extra: object) => {
  const { article, version, shown, warnings } = form.dataset
  const base = `/api/news/review/articles/${article}`
  if (action === 'save') {
    return send('PUT', base, { ...readContent(form), ...extra })
  }
  // The question the editor answered already named what is in doubt.
  const published = {
    version,
    shown,
    ...(Number(warnings) > 0 && { confirmWarnings: true }),
  }
  const body = action === 'publish' ? published : { version }
  return send('POST', `${base}/${action}`, { ...body, ...extra })
}

const doubtText = (form: HTMLElement) => {
  const open = Number(form.dataset.doubts)
  if (!open) return 'Readers see it right away.'
  const what = open === 1 ? '1 doubt is' : `${open} doubts are`
  return `${what} still open. Publishing says you checked them.`
}

/** @returns `false` when the editor does not go on. */
const agrees = async (
  form: HTMLElement,
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
) => {
  const ask = {
    publish: {
      title: 'Publish this article?',
      body: doubtText(form),
      confirmLabel: 'Publish',
      tone: 'default' as const,
    },
    unpublish: {
      title: 'Take this article off the site?',
      body: 'It goes back to the queue.',
      confirmLabel: 'Unpublish',
    },
    rewrite: isDirty && {
      title: 'Replace your edits?',
      body: 'Your unsaved changes will be lost.',
      confirmLabel: 'Rewrite',
    },
  }[action as 'publish']
  if (!ask) return true
  return (await confirmAction({ anchor, ...ask })) === 'confirm'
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
  const agreed = await confirmAction({
    anchor,
    title: isWarning
      ? `${verb} with ${answer.warnings} warnings?`
      : 'Replace the text a person edited?',
    body: answer.message,
    confirmLabel: isWarning ? `${verb} anyway` : 'Replace it',
  })
  if (agreed !== 'confirm') return 'declined'
  return isWarning ? { confirmWarnings: true } : { overwrite: true }
}

export const run = async (
  form: HTMLElement,
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
): Promise<boolean> => {
  if (!(await agrees(form, action, anchor, isDirty))) return false
  toast({ id: 'review', kind: 'working', title: 'Working…' })
  let answer = await call(form, action, {})
  const extra = answer.ok ? null : await retryWith(action, answer, anchor)
  if (extra === 'declined') {
    dismissToast('review')
    return false
  }
  if (extra) answer = await call(form, action, extra)
  if (answer.ok) {
    await done(form, action, answer)
    return true
  }
  const message = answer.message ?? 'Failed'
  toast({ id: 'review', kind: 'error', title: message })
  const alert = form.querySelector<HTMLElement>('[data-review-error]')
  if (alert) {
    alert.textContent = message
    alert.hidden = false
  }
  return false
}
