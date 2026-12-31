/**
 * What happens once the server accepted an action, and how it is undone.
 *
 * @module domains/news/components/review-screen/done
 */
import { clientText } from '@shared/i18n/translate/client'
import { toast } from '@components/toaster'
import { state } from './dirty'
import { goTo } from './go'
import { negotiate } from './negotiate'
import { type Answer, send } from './send'
import type { Action } from './actions'

const TITLES: Record<Action, string> = {
  save: 'Saved',
  publish: 'Published::one',
  unpublish: 'Unpublished',
  discard: 'Discarded',
  rewrite: 'Rewritten',
  restore: 'Restored',
  check: 'Checked',
}

const url = (id: string, action: string) =>
  `/api/news/review/articles/${id}/${action}`

const undo = async (id: string, action: Action, payload: object) => {
  const ask = (extra: object) =>
    send('POST', url(id, action), { ...payload, ...extra })
  // A publish undone meets the same questions as any other.
  const anchor = document.querySelector<HTMLElement>('[data-action="publish"]')
  const answer =
    action === 'publish'
      ? await negotiate(ask, action, anchor ?? document.body)
      : await ask({})
  if (!answer) return
  if (answer.ok) return goTo(id)
  toast({
    id: 'review',
    kind: 'error',
    title: clientText(answer.message ?? 'Failed'),
  })
}

/** Read before the page is swapped away. */
const undoOf = (form: HTMLElement, action: Action, { version }: Answer) => {
  const { article: id = '', shown } = form.dataset
  if (action === 'discard') return () => undo(id, 'restore', { version })
  if (action !== 'unpublish') return null
  const same = { version, shown, confirmWarnings: true }
  return () => undo(id, 'publish', same)
}

const titleFor = (action: Action, { isPlain, unanswered }: Answer) => {
  if (isPlain) return 'The AI did not answer: only the basic facts were written'
  if (unanswered) return 'Nobody could check it. It will be tried again later.'
  return TITLES[action]
}

export const done = async (
  form: HTMLElement,
  action: Action,
  answer: Answer
) => {
  const { article, next } = form.dataset
  // Typed while it was read: a reload would lose it.
  if (action === 'check' && state.isDirty) {
    toast({ id: 'review', kind: 'info', title: 'Checked. Reload to see it.' })
    return
  }
  const titleOf = (root: ParentNode) =>
    root.querySelector('[data-field="title"]')?.textContent?.trim()
  let title = titleOf(form)
  const run = undoOf(form, action, answer)
  const isLate = answer.purge === 'failed' || answer.purge === 'skipped'
  const leaves = action === 'publish' || action === 'discard'
  await goTo(leaves ? next : article)
  // A rewrite changed the title: read it from the page that arrived.
  if (action === 'rewrite') title = titleOf(document)
  toast({
    id: 'review',
    kind: action === 'discard' ? 'removed' : 'success',
    title: clientText(titleFor(action, answer)),
    detail: isLate
      ? clientText('Readers may see the old page for up to 15 minutes.')
      : title,
    action: run
      ? { label: clientText('Undo'), run: () => void run() }
      : undefined,
  })
}
