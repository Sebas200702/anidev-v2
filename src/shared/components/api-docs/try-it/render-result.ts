/**
 * DOM rendering of a Try-it response (status badge, timing, colored body).
 *
 * @module shared/components/api-docs/try-it/render-result
 */
import { coalesceTokens } from '@components/api-docs/token-classes'
import { tokenizeJson } from '@shared/content/api-docs/json-tokens'
import { clientText } from '@shared/i18n/translate/client'
import type { TryResult } from './types'
import { localizeNumber } from '@shared/i18n/format/number'
import { pageLocale } from '@shared/i18n/client'

/** Bodies larger than this render as plain text: coloring them costs more than it helps. */
const COLOR_LIMIT = 100_000

const failureTone = (status: number): string =>
  status >= 400 && status < 500
    ? 'border-warning text-warning'
    : 'border-danger text-danger'

const statusTone = ({ status, ok }: TryResult): string =>
  ok ? 'border-success text-success' : failureTone(status)

const kilobytes = (bytes: number): string =>
  localizeNumber(
    pageLocale(),
    bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`
  )

export const renderResult = (
  container: HTMLElement,
  result: TryResult
): void => {
  const wrapper = document.createElement('div')
  wrapper.className = 'flex flex-col gap-3'

  const meta = document.createElement('p')
  meta.className =
    'font-label flex flex-wrap items-center gap-x-4 gap-y-2 text-xs'

  const badge = document.createElement('span')
  badge.dataset.testid = 'try-status'
  badge.className = `rounded-editorial border px-2 py-1 font-bold ${statusTone(result)}`
  badge.textContent =
    result.status === 0 ? clientText('No response') : `HTTP ${result.status}`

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
    summary.textContent = clientText('Response body')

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
