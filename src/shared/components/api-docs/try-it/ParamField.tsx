/**
 * ParamField — one labelled input of the Try-it form.
 *
 * @module shared/components/api-docs/try-it/ParamField
 */
import type { DocumentedParam } from '@shared/content/api-docs/types'

const FIELD =
  'border-border-strong bg-surface text-on-surface placeholder:text-on-surface-subtle focus-visible:outline-focus rounded-editorial font-label min-h-10 w-full border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1'

interface ParamFieldProps {
  param: DocumentedParam
  inputId: string
  value: string
  onChange: (value: string) => void
}

/** Text input, or a select for an enum. */
export function ParamField({
  param,
  inputId,
  value,
  onChange,
}: ParamFieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={inputId} className="plate-label flex flex-wrap gap-x-2">
        <span className="text-on-surface">{param.name}</span>
        <span>{param.in}</span>
        {param.required ? (
          <span className="text-editorial-ink">required</span>
        ) : null}
      </label>
      {param.options ? (
        <select
          id={inputId}
          className={FIELD}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">
            {param.defaultValue ? `default (${param.defaultValue})` : 'unset'}
          </option>
          {param.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={inputId}
          className={FIELD}
          value={value}
          placeholder={param.defaultValue ?? param.constraints ?? param.type}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  )
}
