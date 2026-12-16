/**
 * ResultPanel — status, timing, size and collapsible JSON of a Try-it request.
 *
 * @module shared/components/api-docs/try-it/ResultPanel
 */
import { tokenizeJson } from '@shared/content/api-docs/json-tokens'
import { coalesceTokens } from '../token-classes'
import type { TryResult } from './types'

/** Bodies larger than this render as plain text: coloring them costs more than it helps. */
const COLOR_LIMIT = 100_000

const statusTone = ({ status, ok }: TryResult) =>
  ok
    ? 'border-success text-success'
    : status >= 400 && status < 500
      ? 'border-warning text-warning'
      : 'border-danger text-danger'

const kilobytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} kB`

/** Renders nothing until a request has finished. */
export function ResultPanel({ result }: { result: TryResult | null }) {
  if (!result) return null
  const colored = result.body.length <= COLOR_LIMIT
  return (
    <div className="flex flex-col gap-3">
      <p className="font-label flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span
          data-testid="try-status"
          className={`rounded-editorial border px-2 py-1 font-bold ${statusTone(result)}`}
        >
          {result.status === 0 ? 'No response' : `HTTP ${result.status}`}
        </span>
        <span className="text-on-surface-muted">{result.ms} ms</span>
        <span className="text-on-surface-muted">{kilobytes(result.bytes)}</span>
      </p>
      {result.notice ? (
        <p
          role="alert"
          className="border-warning text-warning rounded-editorial border-l-2 pl-3 text-sm"
        >
          {result.notice}
        </p>
      ) : null}
      {result.body ? (
        <details open className="group">
          <summary className="plate-label focus-visible:outline-focus min-h-8 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2">
            Response body
          </summary>
          <pre className="border-border bg-surface rounded-editorial font-label mt-2 max-h-96 overflow-auto border p-4 text-xs leading-relaxed">
            <code className="text-on-surface-subtle">
              {colored
                ? coalesceTokens(tokenizeJson(result.body)).map((segment) => (
                    <span key={segment.offset} className={segment.className}>
                      {segment.text}
                    </span>
                  ))
                : result.body}
            </code>
          </pre>
        </details>
      ) : null}
    </div>
  )
}
