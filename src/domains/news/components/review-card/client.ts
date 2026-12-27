/**
 * The buttons of the queue: each acts on the element that carries the article.
 *
 * @module domains/news/components/review-card/client
 */
import { type Action, run } from '@news/components/review-form/actions'

const click = async (button: HTMLButtonElement) => {
  const target = button.closest<HTMLElement>('[data-article]')
  if (!target) return
  button.disabled = true
  await run(target, button.dataset.action as Action, button, false)
  button.disabled = false
}

const bind = () => {
  const root = document.querySelector<HTMLElement>('[data-review-queue]')
  if (!root || root.dataset.bound) return
  root.dataset.bound = 'true'
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      'button[data-action]'
    )
    if (button) void click(button)
  })
}

document.addEventListener('astro:page-load', bind)
bind()
