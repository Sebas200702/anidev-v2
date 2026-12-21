/**
 * Form selectors and state reading for the Try-it controller.
 *
 * @module shared/components/api-docs/try-it/form-state
 */
import { buildRequestPath } from '@shared/content/api-docs/samples'

export const FORM_SELECTOR = 'form[data-try-it]'
export const PARAM_SELECTOR = '[data-try-param]'
export const COPY_SELECTOR = '[data-try-copy]'
export const PREVIEW_SELECTOR = '[data-try-preview]'
export const SUBMIT_SELECTOR = '[data-try-submit]'
export const MISSING_SELECTOR = '[data-try-missing]'
export const RESULT_SELECTOR = '[data-try-result]'

export interface FormState {
  requestPath: string
  curl: string
  missing: string[]
}

export const readFormState = (form: HTMLFormElement): FormState => {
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
