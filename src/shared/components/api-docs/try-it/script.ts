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
import { tokenizeJson } from '@shared/content/api-docs/json-tokens'
import { buildRequestPath } from '@shared/content/api-docs/samples'
import { coalesceTokens } from '@components/api-docs/token-classes'
import { sendRequest } from './send-request'
import type { TryResult } from './types'

const FORM_SELECTOR = 'form[data-try-it]'
const PARAM_SELECTOR = '[data-try-param]'
const COPY_SELECTOR = '[data-try-copy]'
const PREVIEW_SELECTOR = '[data-try-preview]'
const SUBMIT_SELECTOR = '[data-try-submit]'
const MISSING_SELECTOR = '[data-try-missing]'
const RESULT_SELECTOR = '[data-try-result]'

/** Bodies larger than this render as plain text: coloring them costs more than it helps. */
const COLOR_LIMIT = 100_000
const COPY_RESET_MS = 1800

const failureTone = (status: number): string =>
  status >= 400 && status < 500
    ? 'border-warning text-warning'
    : 'border-danger text-danger'

const statusTone = ({ status, ok }: TryResult): string =>
  ok ? 'border-success text-success' : failureTone(status)

const kilobytes = (bytes: number): string =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`

interface FormState {
  requestPath: string
  curl: string
  missing: string[]
}

const readFormState = (form: HTMLFormElement): FormState => {
  const pathTemplate = form.dataset.tryPath ?? ''
  const baseUrl = form.dataset.tryBaseUrl ?? ''
  const pathParams: Record<string, string> = {}
  const queryParams: Record<string, string> = {}
  const missing: string[] = []

  const fields = form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    PARAM_SELECTOR
  )
  for (const field of fields) {
    const name = field.dataset.tryParam
    const place = field.dataset.tryIn
    if (!name) continue
    if (place === 'path') {
      pathParams[name] = field.value
      if (!field.value.trim()) missing.push(name)
    } else if (place === 'query') {
      queryParams[name] = field.value
    }
  }

  const requestPath = buildRequestPath(pathTemplate, pathParams, queryParams)
  return {
    requestPath,
    curl: `curl "${baseUrl}${requestPath}"`,
    missing,
  }
}

const renderResult = (container: HTMLElement, result: TryResult): void => {
  const wrapper = document.createElement('div')
  wrapper.className = 'flex flex-col gap-3'

  const meta = document.createElement('p')
  meta.className =
    'font-label flex flex-wrap items-center gap-x-4 gap-y-2 text-xs'

  const badge = document.createElement('span')
  badge.dataset.testid = 'try-status'
  badge.className = `rounded-editorial border px-2 py-1 font-bold ${statusTone(result)}`
  badge.textContent =
    result.status === 0 ? 'No response' : `HTTP ${result.status}`

  const timing = document.createElement('span')
  timing.className = 'text-on-surface-muted'
  timing.textContent = `${result.ms} ms`

  const size = document.createElement('span')
  size.className = 'text-on-surface-muted'
  size.textContent = kilobytes(result.bytes)

  meta.append(badge, timing, size)
  wrapper.append(meta)

  if (result.notice) {
    const alert = document.createElement('p')
    alert.setAttribute('role', 'alert')
    alert.className =
      'border-warning text-warning rounded-editorial border-l-2 pl-3 text-sm'
    alert.textContent = result.notice
    wrapper.append(alert)
  }

  if (result.body) {
    const details = document.createElement('details')
    details.open = true
    details.className = 'group'

    const summary = document.createElement('summary')
    summary.className =
      'plate-label focus-visible:outline-focus min-h-8 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2'
    summary.textContent = 'Response body'

    const pre = document.createElement('pre')
    pre.className =
      'border-border bg-surface rounded-editorial font-label mt-2 max-h-96 overflow-auto border p-4 text-xs leading-relaxed'

    const code = document.createElement('code')
    code.className = 'text-on-surface-subtle'

    if (result.body.length <= COLOR_LIMIT) {
      const fragment = document.createDocumentFragment()
      for (const segment of coalesceTokens(tokenizeJson(result.body))) {
        const span = document.createElement('span')
        if (segment.className) span.className = segment.className
        span.textContent = segment.text
        fragment.append(span)
      }
      code.append(fragment)
    } else {
      code.textContent = result.body
    }

    pre.append(code)
    details.append(summary, pre)
    wrapper.append(details)
  }

  container.replaceChildren(wrapper)
}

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

    const preview = form.querySelector<HTMLElement>(PREVIEW_SELECTOR)
    if (preview) preview.textContent = state.requestPath

    const submit = form.querySelector<HTMLButtonElement>(SUBMIT_SELECTOR)
    if (submit) {
      submit.disabled = state.missing.length > 0 || isPending
      submit.textContent = isPending ? 'Sending...' : 'Send request'
    }

    const missing = form.querySelector<HTMLElement>(MISSING_SELECTOR)
    if (missing) {
      missing.hidden = state.missing.length === 0
      missing.textContent =
        state.missing.length > 0
          ? `Fill in ${state.missing.join(', ')} first.`
          : ''
    }

    const result = form.querySelector<HTMLElement>(RESULT_SELECTOR)
    if (result) result.setAttribute('aria-busy', String(isPending))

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
  document.addEventListener('submit', onSubmit)
  document.addEventListener('click', onClick)

  const dispose = () => {
    for (const controller of controllers.values()) controller.abort()
    controllers.clear()
    for (const timer of copyTimers.values()) clearTimeout(timer)
    copyTimers.clear()
    document.removeEventListener('input', onFieldChange)
    document.removeEventListener('change', onFieldChange)
    document.removeEventListener('submit', onSubmit)
    document.removeEventListener('click', onClick)
  }
  disposeCurrent = dispose
  return dispose
}
