/**
 * Image-link field of the image search: label, input and an optional action.
 *
 * @module domains/search/components/search-bar/image-search/image-search-fields
 */
import { clientText } from '@shared/i18n/translate/client'
import { IconLink } from '@tabler/icons-react'
import {
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
  useId,
} from 'react'
import { FIELD_CONTROL_CLASS, FIELD_LABEL_CLASS } from './constants'

type Props = {
  imageUrl: string
  onUrlChange: (event: ChangeEvent<HTMLInputElement>) => void
  /** Called on Enter (only needed outside a `<form>`). */
  onEnter?: () => void
  /** Rendered beside the input (the panel's Search button). */
  action?: ReactNode
  /** Hide the "OR" divider above the field. */
  hideDivider?: boolean
}

/** "Paste image link" field. */
export function ImageSearchFields({
  imageUrl,
  onUrlChange,
  onEnter,
  action,
  hideDivider = false,
}: Props) {
  const urlInputId = useId()
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter' || !onEnter) return
    event.preventDefault()
    onEnter()
  }

  return (
    <>
      {hideDivider ? null : (
        <div className="flex items-center gap-3">
          <span className="bg-border h-px flex-1" />
          <span className="plate-label text-10">{clientText('OR')}</span>
          <span className="bg-border h-px flex-1" />
        </div>
      )}

      <div>
        <label htmlFor={urlInputId} className={FIELD_LABEL_CLASS}>
          {clientText('Paste image link')}
        </label>
        <div className="flex items-center gap-2">
          <div className={`${FIELD_CONTROL_CLASS} min-w-0 flex-1`}>
            <IconLink
              aria-hidden="true"
              className="text-on-surface-subtle size-4 shrink-0"
              strokeWidth={1.5}
            />
            <input
              id={urlInputId}
              type="url"
              value={imageUrl}
              onChange={onUrlChange}
              onKeyDown={handleKeyDown}
              placeholder="https://example.com/frame.jpg"
              className="font-label text-on-surface placeholder:text-on-surface-subtle min-w-0 flex-1 bg-transparent text-sm focus-visible:outline-none"
            />
          </div>
          {action}
        </div>
      </div>
    </>
  )
}
