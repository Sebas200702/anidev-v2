/**
 * Client enhancement for the showcase controls.
 *
 * @module shared/components/showcase/script
 * @remarks
 * The form already works on its own — this only removes the click. On a control
 * change it debounces, then navigates to the URL the form would have submitted,
 * so View Transitions swaps in fresh server-rendered output.
 *
 * Mirrors {@link initCarousel}: returns a disposer, and the page re-initializes
 * on `astro:page-load` so listeners never stack across navigations.
 */
import { navigate } from 'astro:transitions/client'
import { SHOWCASE_DEBOUNCE_MS, SHOWCASE_FORM_ID } from './constants'
import { isUntouched } from './untouched'

interface ShowcaseControlsHandle {
  destroy: () => void
}

/**
 * Wires the controls form currently in the DOM.
 *
 * @returns A disposer, or `undefined` when the page has no controls form (the
 * index view)
 *
 * @example
 * ```typescript
 * let handle = initShowcaseControls()
 * document.addEventListener('astro:page-load', () => {
 *   handle?.destroy()
 *   handle = initShowcaseControls()
 * })
 * ```
 */
export const initShowcaseControls = (): ShowcaseControlsHandle | undefined => {
  const form = document.getElementById(SHOWCASE_FORM_ID)
  if (!(form instanceof HTMLFormElement)) return

  let timer: ReturnType<typeof setTimeout> | undefined

  const submitToUrl = () => {
    const query = new URLSearchParams(
      new FormData(form) as unknown as Record<string, string>
    )
    // Fields still showing the loaded record stay out of the URL, unless the
    // URL already set them: a new record id then brings its own values.
    for (const field of Array.from(form.elements ?? [])) {
      const { name } = field as HTMLInputElement
      if (!name || !isUntouched(field as HTMLInputElement)) continue
      if (!new URLSearchParams(location.search).has(name)) query.delete(name)
    }
    navigate(`${form.getAttribute('action') ?? ''}?${query.toString()}`)
  }

  const schedule = (delay: number) => {
    clearTimeout(timer)
    timer = setTimeout(submitToUrl, delay)
  }

  const onInput = () => schedule(SHOWCASE_DEBOUNCE_MS)
  const onChange = () => schedule(0)

  // The steppers ship hidden: without JavaScript the number is typed.
  const steppers = form.querySelectorAll<HTMLButtonElement>('[data-step]')
  for (const button of steppers) button.hidden = false

  const onStep = (event: Event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      '[data-step]'
    )
    const input = document.getElementById(button?.dataset.stepFor ?? '')
    if (!button || !(input instanceof HTMLInputElement)) return
    const next = Number(input.value || 0) + Number(button.dataset.step)
    if (!Number.isFinite(next)) return
    input.value = String(Math.round(next * 100) / 100)
    schedule(SHOWCASE_DEBOUNCE_MS)
  }

  form.addEventListener('input', onInput)
  form.addEventListener('change', onChange)
  form.addEventListener('click', onStep)

  const destroy = () => {
    clearTimeout(timer)
    form.removeEventListener('input', onInput)
    form.removeEventListener('change', onChange)
    form.removeEventListener('click', onStep)
  }

  return { destroy }
}
