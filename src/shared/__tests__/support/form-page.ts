/**
 * Page parts and browser stubs shared by the tests of form scripts.
 *
 * @module shared/__tests__/support/form-page
 */
import { vi } from 'vitest'

/** Same parts as `TextField`. */
export const field = (name: string, kind = 'text') => `
  <div data-field="${name}"><div>
    <input name="${name}" type="${kind}" />
    <button type="button" data-password-toggle></button>
  </div><p data-field-error></p></div>`

/** `FormAlert` and `SubmitButton`. */
export const formEnd = `
  <div hidden><span data-form-error></span></div>
  <button type="submit" disabled>Send</button>`

export interface Answer {
  status?: number
  body?: unknown
  headers?: Record<string, string>
}

/** Answers every request in order; the last answer repeats. */
export const stubFetch = (...answers: Answer[]) => {
  const queue = [...answers]
  const mock = vi.fn(async (_url: string, _init?: RequestInit) => {
    const next = queue.length > 1 ? queue.shift() : queue[0]
    const { status = 200, body = {}, headers } = next ?? {}
    return new Response(JSON.stringify(body), { status, headers })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

/** Replaces navigation, which the test page cannot do. */
export const stubNavigation = () =>
  vi.spyOn(window.location, 'assign').mockImplementation(() => {})

/** Lets pending promises finish. */
export const settle = () => new Promise((resolve) => setTimeout(resolve, 5))
