/**
 * Upload zone of the image search: drop target, picker and preview.
 *
 * @module domains/search/components/search-bar/image-search/image-search-dropzone
 */
import { clientText } from '@shared/i18n/translate/client'
import { Picture } from '@components/picture/Picture'
import { IconUpload } from '@tabler/icons-react'
import type { ChangeEvent, RefObject } from 'react'
import { formatFileSize } from './format'
import type { DropHandlers } from './use-image-drop'
import { qsWords } from '@search/components/quick-search/text'

type Props = {
  file: File | null
  previewUrl: string | null
  isDragging: boolean
  inputRef: RefObject<HTMLInputElement | null>
  dropHandlers?: DropHandlers
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onClear: () => void
}

/** Dashed plate that takes a dropped or picked image and previews it. */
export function ImageSearchDropzone({
  file,
  previewUrl,
  isDragging,
  inputRef,
  dropHandlers,
  onFileChange,
  onClear,
}: Props) {
  return (
    <section
      aria-label={clientText('Image upload dropzone')}
      {...dropHandlers}
      data-dragging={isDragging ? 'true' : 'false'}
      className={`rounded-editorial border-2 border-dashed p-3 transition-colors motion-reduce:transition-none ${
        isDragging
          ? 'border-brand-700 bg-brand-950'
          : 'border-border-strong bg-surface hover:border-on-surface-subtle'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={onFileChange}
        className="sr-only"
        aria-label={clientText('Upload anime screenshot or character image')}
      />

      {file && previewUrl ? (
        <div className="flex flex-col gap-3">
          <Picture
            imageUrl={previewUrl}
            alt={file.name}
            optimize={false}
            placeholder={false}
            loading="eager"
            imageStyles="border-border-strong rounded-editorial aspect-video w-full border"
          />
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-heading text-on-surface truncate text-sm font-semibold">
                {file.name}
              </p>
              <p className="plate-label text-10">
                {qsWords().number(formatFileSize(file.size))}
              </p>
            </div>
            <button
              type="button"
              onClick={onClear}
              className="button-ghost px-3! py-1.5!"
            >
              {clientText('Remove')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1.5 py-4 text-center">
          <IconUpload
            aria-hidden="true"
            className="text-editorial-ink size-6"
            strokeWidth={1.5}
          />
          {isDragging ? (
            <p className="text-on-surface text-sm font-semibold">
              {clientText('Release to search this image')}
            </p>
          ) : (
            <p className="text-on-surface text-sm">
              {clientText('Drag an image here, or')}{' '}
              <button
                type="button"
                data-panel-focus
                onClick={() => inputRef.current?.click()}
                className="text-editorial-ink focus-visible:outline-focus font-semibold underline underline-offset-4 hover:cursor-pointer focus-visible:outline-2"
              >
                {clientText('browse files')}
              </button>
            </p>
          )}
          <p className="plate-label text-10">
            {clientText('JPEG, PNG, or WebP')}
          </p>
        </div>
      )}
    </section>
  )
}
