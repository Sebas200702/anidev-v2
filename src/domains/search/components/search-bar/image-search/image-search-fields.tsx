/**
 * URL input and layer select of the image-search dialog.
 *
 * @module domains/search/components/search-bar/image-search/image-search-fields
 */
import type { ImageSearchMode } from '@search/schemas/image-search-schema'
import { IconLink } from '@tabler/icons-react'
import { type ChangeEvent, useId } from 'react'
import {
  FIELD_CONTROL_CLASS,
  FIELD_LABEL_CLASS,
  MODE_OPTIONS,
} from './constants'

type Props = {
  imageUrl: string
  mode: ImageSearchMode
  onUrlChange: (event: ChangeEvent<HTMLInputElement>) => void
  onModeChange: (mode: ImageSearchMode) => void
}

/** "Image URL" + "Search Layer" fields. */
export function ImageSearchFields({
  imageUrl,
  mode,
  onUrlChange,
  onModeChange,
}: Props) {
  const urlInputId = useId()
  const modeSelectId = useId()

  return (
    <>
      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="plate-label text-[10px]">OR</span>
        <span className="bg-border h-px flex-1" />
      </div>

      <div>
        <label htmlFor={urlInputId} className={FIELD_LABEL_CLASS}>
          Image URL
        </label>
        <div className={FIELD_CONTROL_CLASS}>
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
            placeholder="https://example.com/frame.jpg"
            className="font-label text-on-surface placeholder:text-on-surface-subtle min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor={modeSelectId} className={FIELD_LABEL_CLASS}>
          Search Layer
        </label>
        <select
          id={modeSelectId}
          value={mode}
          onChange={(event) =>
            onModeChange(event.target.value as ImageSearchMode)
          }
          className="bg-surface border-border-strong focus-visible:outline-focus font-label text-on-surface rounded-editorial h-11 w-full border px-3 text-sm focus-visible:outline-2"
        >
          {MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </>
  )
}
