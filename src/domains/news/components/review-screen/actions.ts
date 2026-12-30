/**
 * The actions of the action bar, with their confirmations. The form carries
 * what they act on: `data-article`, `data-version`, `data-shown`.
 *
 * @module domains/news/components/review-screen/actions
 */
import { clientText } from '@shared/i18n/translate/client'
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
  if (!open) return clientText('Readers see it right away.')
  if (open === 1) {
    return clientText(
      '1 doubt is still open. Publishing says you checked them.'
    )
  }
  return clientText(
    '{count} doubts are still open. Publishing says you checked them.',
    { count: open }
  )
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
      title: clientText('Publish this article?'),
      body: doubtText(form),
      confirmLabel: clientText('Publish'),
      tone: 'default' as const,
    },
    unpublish: {
      title: clientText('Take this article off the site?'),
      body: clientText('It goes back to the queue.'),
      confirmLabel: clientText('Unpublish'),
    },
    rewrite: isDirty && {
      title: clientText('Replace your edits?'),
      body: clientText('Your unsaved changes will be lost.'),
      confirmLabel: clientText('Rewrite'),
    },
  }[action as 'publish']
  if (!ask) return true
  return (await confirmAction({ anchor, ...ask })) === 'confirm'
}

const warningTitle = (isSave: boolean, count: number) =>
  isSave
    ? clientText('Save with {count} warnings?', { count })
    : clientText('Publish with {count} warnings?', { count })

const anyway = (isSave: boolean) =>
  isSave ? clientText('Save anyway') : clientText('Publish anyway')

/** The confirmation a refusal asks for, as the field that grants it. */
const retryWith = async (
  action: Action,
  answer: Answer,
  anchor: HTMLElement
) => {
  const isSave = action === 'save'
  const isWarning = answer.reason === 'confirm-warnings'
  if (!isWarning && answer.reason !== 'confirm-overwrite') return null
  const agreed = await confirmAction({
    anchor,
    title: isWarning
      ? warningTitle(isSave, answer.warnings ?? 0)
      : clientText('Replace the text a person edited?'),
    body: answer.message && clientText(answer.message),
    confirmLabel: isWarning ? anyway(isSave) : clientText('Replace it'),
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
  toast({ id: 'review', kind: 'working', title: clientText('Working…') })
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
  const message = clientText(answer.message ?? 'Failed')
  toast({ id: 'review', kind: 'error', title: message })
  const alert = form.querySelector<HTMLElement>('[data-review-error]')
  if (alert) {
    alert.textContent = message
    alert.hidden = false
  }
  return false
}
