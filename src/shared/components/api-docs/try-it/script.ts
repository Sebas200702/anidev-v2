/**
 * Delegated controller for every Try-it form on `/docs`.
 *
 * @module shared/components/api-docs/try-it/script
 * @remarks
 * One set of document listeners drives every `<form data-try-it>` on the page
 * without hydrating React islands. Handles live URL preview, required path
 * parameter validation, same-origin GET execution with in-flight abort,
 * syntax-colored JSON response rendering and copy-as-curl.
 */
import {
  COPY_SELECTOR,
  FORM_SELECTOR,
  type FormState,
  RESULT_SELECTOR,
  readFormState,
} from './form-state'
import { paintForm } from './paint-form'
import { renderResult } from './render-result'
import { sendRequest } from './send-request'

const COPY_RESET_MS = 1800

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener set for every Try-it form on `/docs`.
 *
 * @remarks Idempotent: a second call replaces the previous listeners.
 * @returns A disposer that aborts in-flight requests and removes listeners.
 */
export const initTryIt = (): (() => void) => {
  disposeCurrent?.()

  const controllers = new Map<HTMLFormElement, AbortController>()
  const copyTimers = new Map<HTMLButtonElement, ReturnType<typeof setTimeout>>()

  const syncForm = (form: HTMLFormElement): FormState => {
    const state = readFormState(form)
    const isPending = controllers.has(form)

    paintForm(form, state, isPending)

    return state
  }

  const onFieldChange = (event: Event): void => {
    if (!(event.target instanceof Element)) return
    const form = event.target.closest<HTMLFormElement>(FORM_SELECTOR)
    if (form) syncForm(form)
  }

  const onSubmit = async (event: SubmitEvent): Promise<void> => {
    if (!(event.target instanceof HTMLFormElement)) return
    if (!event.target.matches(FORM_SELECTOR)) return
    event.preventDefault()

    const form = event.target
    const state = readFormState(form)
    if (state.missing.length > 0) {
      syncForm(form)
      return
    }

    controllers.get(form)?.abort()
    const current = new AbortController()
    controllers.set(form, current)
    syncForm(form)

    try {
      const response = await sendRequest(
        `/api${state.requestPath}`,
        current.signal
      )
      if (controllers.get(form) !== current) return
      const container = form.querySelector<HTMLElement>(RESULT_SELECTOR)
      if (container) renderResult(container, response)
    } catch {
      return // aborted by a newer request or page unload
    }

    if (controllers.get(form) === current) {
      controllers.delete(form)
      syncForm(form)
    }
  }

  const onClick = async (event: MouseEvent): Promise<void> => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>(COPY_SELECTOR)
    if (!button) return
    const form = button.closest<HTMLFormElement>(FORM_SELECTOR)
    if (!form) return

    const { curl } = readFormState(form)
    const previousTimer = copyTimers.get(button)
    if (previousTimer) clearTimeout(previousTimer)

    try {
      await navigator.clipboard.writeText(curl)
      button.textContent = 'Copied'
      copyTimers.set(
        button,
        setTimeout(() => {
          button.textContent = 'Copy as curl'
          copyTimers.delete(button)
        }, COPY_RESET_MS)
      )
    } catch {
      button.textContent = 'Copy as curl'
    }
  }

  document.addEventListener('input', onFieldChange)
  document.addEventListener('change', onFieldChange)
  // Capture phase: Astro's ClientRouter also listens for `submit` on
  // `document` and was registered first, so in the bubble phase it would
  // navigate (swapping the form out) before this handler could prevent it.
  document.addEventListener('submit', onSubmit, { capture: true })
  document.addEventListener('click', onClick)

  const dispose = () => {
    for (const controller of controllers.values()) controller.abort()
    controllers.clear()
    for (const timer of copyTimers.values()) clearTimeout(timer)
    copyTimers.clear()
    document.removeEventListener('input', onFieldChange)
    document.removeEventListener('change', onFieldChange)
    document.removeEventListener('submit', onSubmit, { capture: true })
    document.removeEventListener('click', onClick)
  }
  disposeCurrent = dispose
  return dispose
}
