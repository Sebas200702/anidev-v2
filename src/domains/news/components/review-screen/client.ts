/**
 * Wires the review page. Nothing is sent without a button press, and a
 * refused save leaves every text as typed.
 *
 * @module domains/news/components/review-screen/client
 */
import { clientText } from '@shared/i18n/translate/client'
import { navigate } from 'astro:transitions/client'
import { searchEntries } from '@news/components/review-pickers/entry-search'
import { type Action, run } from './actions'
import { mayLeave, setDirty, state } from './dirty'
import { focus } from './go'
import { onKey, onPaste } from './keys'
import { onPick } from './picks'

const screen = () => document.querySelector('[data-review-screen]')
const form = () =>
  document.querySelector<HTMLFormElement>('[data-review-article]')

const click = async (target: HTMLFormElement, button: HTMLButtonElement) => {
  const { action } = button.dataset
  if (!action) return
  const wasDirty = state.isDirty
  button.disabled = true
  // The page that follows a success must not be stopped by the question.
  // A check blocks no edit, so it leaves what is typed as it is.
  if (action !== 'check') state.isDirty = false
  const isDone = await run(target, action as Action, button, wasDirty)
  if (isDone) return
  if (action !== 'check') state.isDirty = wasDirty
  button.disabled = false
}

const bind = () => {
  const target = form()
  if (!target || target.dataset.bound) return
  target.dataset.bound = 'true'
  setDirty(target, false)
  target.addEventListener('submit', (event) => event.preventDefault())
  target.addEventListener('input', (event) => {
    const field = event.target as HTMLInputElement
    // Looking something up changes nothing of the article.
    if (field.type === 'search') searchEntries(field)
    else setDirty(target, true)
  })
  target.addEventListener('change', (event) => {
    onPick(target, event.target as HTMLInputElement)
  })
  target.addEventListener('click', (event) => {
    const button = (event.target as Element).closest('button')
    if (button?.hasAttribute('data-jump')) {
      target.querySelector('mark')?.scrollIntoView({ block: 'center' })
    } else if (button) void click(target, button)
  })
}

/** Puts the focus on what was opened, and says it. */
const arrive = () => {
  bind()
  const wanted = focus.next
  focus.next = null
  if (!screen() || !wanted) return
  const current = '[data-review-row][aria-current="page"]'
  const isPhone = window.matchMedia('(max-width: 767px)').matches
  const title = document.querySelector<HTMLElement>('[data-review-focus]')
  const row = document.querySelector<HTMLElement>(current)
  const next = wanted === 'row' && !isPhone ? row : (title ?? row)
  next?.focus({ preventScroll: wanted === 'row' })
  const live = document.querySelector<HTMLElement>('[data-review-live]')
  const name = document.querySelector('[data-field="title"]')?.textContent
  setTimeout(() => {
    if (!live) return
    live.textContent = name
      ? clientText('Showing {name}', { name })
      : clientText('Nothing waiting')
  }, 100)
}

/** A link away from unsaved text asks first. */
const guard = (event: MouseEvent) => {
  const link = (event.target as Element).closest?.('a[href]')
  if (!state.isDirty || !form() || !(link instanceof HTMLAnchorElement)) return
  if (link.target === '_blank' || link.hash) return
  event.preventDefault()
  event.stopPropagation()
  void mayLeave(link).then((may) => {
    if (may) navigate(link.href)
  })
}

document.addEventListener('click', guard, true)
document.addEventListener('keydown', (event) => screen() && onKey(event))
document.addEventListener('paste', (event) => screen() && onPaste(event))
window.addEventListener('beforeunload', (event) => {
  if (state.isDirty && form()) event.preventDefault()
})
document.addEventListener('astro:after-swap', () => {
  state.isDirty = false
})
document.addEventListener('astro:page-load', arrive)
bind()
