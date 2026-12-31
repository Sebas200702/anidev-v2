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
import { negotiate } from './negotiate'
import { send } from './send'

export type Action =
  'save' | 'publish' | 'unpublish' | 'discard' | 'restore' | 'rewrite' | 'check'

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
  // With alerts open, the server's list is the one question.
  if (action === 'publish' && Number(form.dataset.blocking) > 0) return true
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

export const run = async (
  form: HTMLElement,
  action: Action,
  anchor: HTMLElement,
  isDirty: boolean
): Promise<boolean> => {
  if (!(await agrees(form, action, anchor, isDirty))) return false
  toast({ id: 'review', kind: 'working', title: clientText('Working…') })
  const ask = (extra: object) => call(form, action, extra)
  const answer = await negotiate(ask, action, anchor)
  if (!answer) {
    dismissToast('review')
    return false
  }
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
