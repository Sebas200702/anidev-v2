/**
 * The write buttons of the queue.
 *
 * @module domains/news/components/review-queue/client
 */
import { toast, toastAfterReload } from '@components/toaster'
import { send } from '@news/components/review-form/send'

const write = async (button: HTMLButtonElement) => {
  const url = button.dataset.reviewPost as string
  const buttons =
    document.querySelectorAll<HTMLButtonElement>('[data-review-post]')
  for (const other of buttons) other.disabled = true
  toast({ id: 'review', kind: 'working', title: 'Writing…' })
  const answer = await send('POST', url, {})
  if (answer.ok) {
    const title = answer.message ?? 'Draft written'
    toastAfterReload({ id: 'review', kind: 'success', title })
    location.reload()
    return
  }
  toast({ id: 'review', kind: 'error', title: answer.message ?? 'Failed' })
  for (const other of buttons) other.disabled = false
}

const bind = () => {
  const root = document.querySelector<HTMLElement>('[data-review-queue]')
  if (!root || root.dataset.bound) return
  root.dataset.bound = 'true'
  root.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-review-post]'
    )
    if (button) void write(button)
  })
}

document.addEventListener('astro:page-load', bind)
bind()
