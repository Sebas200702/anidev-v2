/**
 * Delegated click handler of every add-to-queue button on the page.
 *
 * @module shared/components/queue-add-button/script
 * @remarks
 * One capture-phase listener on `document` serves every card, so a button
 * that sits over a card link never follows the link. The request goes to the
 * player shell as {@link QUEUE_ADD_EVENT}.
 */
import { holdQueueAdd, QUEUE_ADD_EVENT } from './events'
import { readQueueAddRequest } from './request'

const onClick = (event: MouseEvent): void => {
  const target = event.target
  if (!(target instanceof Element)) return
  const button = target.closest<HTMLElement>('[data-queue-add]')
  if (!button) return
  event.preventDefault()
  event.stopPropagation()
  const request = readQueueAddRequest(button.dataset)
  if (!request) return
  const isUnanswered = globalThis.dispatchEvent(
    new CustomEvent(QUEUE_ADD_EVENT, { detail: request, cancelable: true })
  )
  // The shell has not hydrated yet: it takes the request when it mounts.
  if (isUnanswered) holdQueueAdd(request)
}

/**
 * Starts listening for add-to-queue clicks.
 *
 * @returns A function that stops listening.
 */
export const initQueueAdd = (): (() => void) => {
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
