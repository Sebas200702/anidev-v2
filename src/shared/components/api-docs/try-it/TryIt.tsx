/**
 * TryIt — editable request panel: sends a same-origin GET and shows the answer.
 *
 * @module shared/components/api-docs/try-it/TryIt
 * @remarks
 * The only client JavaScript of `/docs`. Hydrated on `client:visible`, it
 * starts from the endpoint's example values, aborts a previous request when
 * sending a new one and announces the outcome through a live region.
 */
import { useId, useState } from 'react'
import { ParamField } from './ParamField'
import { ResultPanel } from './ResultPanel'
import type { TryItProps } from './types'
import { useTryIt } from './use-try-it'

/** Interactive "Try it" panel of one endpoint. */
export function TryIt(props: TryItProps) {
  const baseId = useId()
  const state = useTryIt(props)
  const [copied, setCopied] = useState(false)
  const { endpoint } = props

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(state.curl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (state.canSend) void state.send()
      }}
    >
      {endpoint.params.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {endpoint.params.map((param) => (
            <ParamField
              key={`${param.in}-${param.name}`}
              param={param}
              inputId={`${baseId}-${param.name}`}
              value={state.values[param.name] ?? ''}
              onChange={(value) => state.setValue(param.name, value)}
            />
          ))}
        </div>
      ) : (
        <p className="text-on-surface-muted text-sm">
          This endpoint takes no parameters.
        </p>
      )}
      <p className="border-border bg-surface rounded-editorial font-label overflow-x-auto border px-3 py-2 text-xs whitespace-nowrap">
        <span className="text-editorial-ink">GET</span> /api{state.requestPath}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className="button-primary"
          disabled={!state.canSend}
        >
          {state.pending ? 'Sending...' : 'Send request'}
        </button>
        <button type="button" className="button-secondary" onClick={copy}>
          {copied ? 'Copied' : 'Copy as curl'}
        </button>
        {state.missing.length > 0 ? (
          <span className="text-warning text-sm">
            Fill in {state.missing.join(', ')} first.
          </span>
        ) : null}
      </div>
      <div aria-live="polite" aria-busy={state.pending}>
        <ResultPanel result={state.result} />
      </div>
    </form>
  )
}
