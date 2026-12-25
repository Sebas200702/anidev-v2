// @vitest-environment happy-dom
/**
 * Unit tests for the delegated Try-it controller on `/docs`.
 *
 * @module shared/__tests__/api-docs/try-it-script
 */
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initTryIt } from '@components/api-docs/try-it/script'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)

let host: HTMLElement
let dispose: () => void

const mountForm = (html?: string) => {
  host.innerHTML =
    html ??
    `
    <form data-try-it data-try-path="/anime/:malId" data-try-base-url="https://anidev.app/api">
      <input data-try-param="malId" data-try-in="path" value="1" />
      <input data-try-param="q" data-try-in="query" value="" />
      <select data-try-param="sort" data-try-in="query">
        <option value="" selected>unset</option>
        <option value="score">score</option>
      </select>
      <p>GET /api<span data-try-preview>/anime/1</span></p>
      <button type="submit" data-try-submit>Send request</button>
      <button type="button" data-try-copy>Copy as curl</button>
      <span data-try-missing hidden></span>
      <div data-try-result aria-live="polite" aria-busy="false"></div>
    </form>
  `
  dispose = initTryIt()
}

const form = () => host.querySelector('form') as HTMLFormElement
const preview = () => host.querySelector('[data-try-preview]') as HTMLElement
const submitBtn = () =>
  host.querySelector('[data-try-submit]') as HTMLButtonElement
const copyBtn = () => host.querySelector('[data-try-copy]') as HTMLButtonElement
const missingEl = () => host.querySelector('[data-try-missing]') as HTMLElement
const resultEl = () => host.querySelector('[data-try-result]') as HTMLElement
const field = (name: string) =>
  host.querySelector(`[data-try-param="${name}"]`) as
    | HTMLInputElement
    | HTMLSelectElement

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  dispose = () => {}
})

afterEach(() => {
  dispose()
  host.remove()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

describe('initTryIt', () => {
  it('updates URL preview on input and select change', () => {
    mountForm()
    field('malId').value = '5114'
    field('malId').dispatchEvent(new Event('input', { bubbles: true }))
    expect(preview().textContent).toBe('/anime/5114')

    field('q').value = 'bebop'
    field('q').dispatchEvent(new Event('input', { bubbles: true }))
    field('sort').value = 'score'
    field('sort').dispatchEvent(new Event('change', { bubbles: true }))
    expect(preview().textContent).toBe('/anime/5114?q=bebop&sort=score')
  })

  it('prevents the submit before a router listener registered earlier sees it', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockReturnValue(new Promise<Response>(() => undefined))
    )
    const seen: boolean[] = []
    const router = (event: Event) => seen.push(event.defaultPrevented)
    document.addEventListener('submit', router)
    try {
      mountForm()
      submitBtn().click()
      expect(seen).toEqual([true])
    } finally {
      document.removeEventListener('submit', router)
    }
  })

  it('disables submit and shows missing notice when a path param is empty', () => {
    mountForm()
    field('malId').value = '   '
    field('malId').dispatchEvent(new Event('input', { bubbles: true }))
    expect(submitBtn().disabled).toBe(true)
    expect(missingEl().hidden).toBe(false)
    expect(missingEl().textContent).toBe('Fill in malId first.')

    field('malId').value = '21'
    field('malId').dispatchEvent(new Event('input', { bubbles: true }))
    expect(submitBtn().disabled).toBe(false)
    expect(missingEl().hidden).toBe(true)
    expect(missingEl().textContent).toBe('')
  })

  it('sends a GET request, toggles pending state and renders colored JSON', async () => {
    let resolveFetch!: (value: Response) => void
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve
        })
    )
    vi.stubGlobal('fetch', fetchMock)

    mountForm()
    form().dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/anime/1',
      expect.objectContaining({
        headers: { accept: 'application/json' },
      })
    )
    expect(submitBtn().disabled).toBe(true)
    expect(submitBtn().textContent).toBe('Sending...')
    expect(resultEl().getAttribute('aria-busy')).toBe('true')

    resolveFetch(new Response('{"ok":true,"count":2}', { status: 200 }))

    await vi.waitFor(() => {
      const status = resultEl().querySelector('[data-testid="try-status"]')
      expect(status?.textContent).toBe('HTTP 200')
    })

    expect(submitBtn().disabled).toBe(false)
    expect(submitBtn().textContent).toBe('Send request')
    expect(resultEl().getAttribute('aria-busy')).toBe('false')
    expect(resultEl().querySelector('details')?.open).toBe(true)
    expect(resultEl().querySelector('code')?.textContent).toContain(
      '"ok": true'
    )
  })

  it('renders an alert notice on network error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('offline')
      })
    )

    mountForm()
    form().dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )

    await vi.waitFor(() => {
      const status = resultEl().querySelector('[data-testid="try-status"]')
      expect(status?.textContent).toBe('No response')
    })
    const alert = resultEl().querySelector('[role="alert"]')
    expect(alert?.textContent).toContain('Network error')
  })

  it('aborts the previous request when submitting a newer one', async () => {
    const signals: AbortSignal[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        const signal = init?.signal as AbortSignal
        signals.push(signal)
        return new Promise<Response>((resolve, reject) => {
          signal.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError'))
          )
          if (signals.length === 2) {
            resolve(new Response('{"second":true}', { status: 200 }))
          }
        })
      })
    )

    mountForm()
    form().dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )
    field('malId').value = '2'
    field('malId').dispatchEvent(new Event('input', { bubbles: true }))
    form().dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    )

    expect(signals).toHaveLength(2)
    expect(signals[0]?.aborted).toBe(true)
    expect(signals[1]?.aborted).toBe(false)

    await vi.waitFor(() => {
      expect(resultEl().querySelector('code')?.textContent).toContain(
        '"second": true'
      )
    })
  })

  it('copies the current curl command and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    mountForm()
    field('q').value = 'eva'
    field('q').dispatchEvent(new Event('input', { bubbles: true }))
    copyBtn().click()

    await vi.waitFor(() => {
      expect(lastToast(m)).toMatchObject({ kind: 'success', title: 'Copied' })
    })
    expect(writeText).toHaveBeenCalledWith(
      'curl "https://anidev.app/api/anime/1?q=eva"'
    )
    expect(copyBtn().textContent).toBe('Copy as curl')
  })

  it('says when the command cannot be copied', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })

    mountForm()
    copyBtn().click()

    await vi.waitFor(() => {
      expect(lastToast(m)).toMatchObject({
        kind: 'error',
        title: 'Could not copy',
      })
    })
  })
})
