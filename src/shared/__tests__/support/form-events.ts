/**
 * Events and reads shared by the tests of form scripts.
 *
 * @module shared/__tests__/support/form-events
 */

/** First match; a missing element fails the test with its selector. */
export const get = <T extends HTMLElement = HTMLElement>(
  selector: string
): T => {
  const element = document.querySelector<T>(selector)
  if (!element) throw new Error(`Nothing matches ${selector}`)
  return element
}

export const fire = (selector: string, name: string) =>
  get(selector).dispatchEvent(
    new Event(name, { bubbles: true, cancelable: true })
  )

export const type = (selector: string, value: string) => {
  get<HTMLInputElement>(selector).value = value
  fire(selector, 'input')
}

/** Checks a box or an option, as a click does. */
export const choose = (selector: string) => {
  get<HTMLInputElement>(selector).checked = true
  fire(selector, 'input')
  fire(selector, 'change')
}

export const press = (selector: string, key: string) =>
  get(selector).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  )

export const submit = () => fire('form', 'submit')

export const getAlert = () => get('[data-form-error]').textContent

export const getFieldError = (name: string) =>
  get(`[data-field="${name}"] [data-field-error]`).textContent
