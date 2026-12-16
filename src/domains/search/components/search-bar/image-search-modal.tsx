/**
 * ImageSearchTrigger — icon button and modal for visual anime search.
 *
 * @module domains/search/components/search-bar/image-search-modal
 * @remarks
 * Opens an accessible dialog (`role="dialog"`) that submits an uploaded image
 * file (`FormData`) or image URL (JSON) to `POST /api/search/image` and renders
 * the matched layer metadata and anime result cards.
 */
import type {
  ImageSearchLayer,
  ImageSearchMode,
  ImageSearchResponse,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'
import {
  IconAlertCircle,
  IconCamera,
  IconLink,
  IconLoader2,
  IconStar,
  IconUpload,
  IconX,
} from '@tabler/icons-react'
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import { ImageSearchCandidates } from './image-search-candidates'
import { ImageSearchFeedback } from './image-search-feedback'

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const LAYER_LABELS: Record<ImageSearchLayer, string> = {
  hash: 'Catalog image',
  trace_moe: 'trace.moe',
  animetrace: 'AnimeTrace',
  vision_llm: 'Gemini Vision',
  none: 'No match',
}

const MODE_OPTIONS: ReadonlyArray<{ value: ImageSearchMode; label: string }> = [
  { value: 'auto', label: 'Auto (Cascade)' },
  { value: 'trace_moe', label: 'trace.moe (Scene)' },
  { value: 'animetrace', label: 'AnimeTrace (Character)' },
  { value: 'vision_llm', label: 'Gemini Vision (AI)' },
]

function formatTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Compact camera icon button for `SearchBar` that opens the visual search
 * modal on click.
 */
export function ImageSearchTrigger() {
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [mode, setMode] = useState<ImageSearchMode>('auto')
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ImageSearchResult | null>(null)

  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const titleId = useId()
  const urlInputId = useId()
  const modeSelectId = useId()

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  const handleClose = useCallback(() => {
    setOpen(false)
    requestAnimationFrame(() => {
      triggerRef.current?.focus()
    })
  }, [])

  useEffect(() => {
    if (!open) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        handleClose()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, handleClose])

  const selectFile = useCallback((candidate: File | null) => {
    if (!candidate) return
    if (!ACCEPTED_MIME_TYPES.has(candidate.type)) {
      setError('Please select a JPEG, PNG, or WebP image.')
      return
    }
    setError(null)
    setFile(candidate)
    setImageUrl('')
  }, [])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null
    selectFile(selected)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0] ?? null
    selectFile(dropped)
  }

  const handleUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setImageUrl(value)
    if (value.trim().length > 0 && file) {
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    if (error) setError(null)
  }

  const clearFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    const trimmedUrl = imageUrl.trim()
    if (!file && !trimmedUrl) {
      setError('Upload an image or paste an image URL to search.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      let response: Response
      if (file) {
        const formData = new FormData()
        formData.append('image', file)
        formData.append('mode', mode)
        response = await fetch('/api/search/image', {
          method: 'POST',
          body: formData,
        })
      } else {
        response = await fetch('/api/search/image', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: trimmedUrl, mode }),
        })
      }

      const payload = (await response.json().catch(() => null)) as
        | ImageSearchResponse
        | { error?: { message?: string }; message?: string }
        | null

      if (!response.ok) {
        const errPayload = payload as {
          error?: { message?: string }
          message?: string
        } | null
        const message =
          errPayload?.error?.message ??
          errPayload?.message ??
          `Image search failed (${response.status})`
        setError(message)
        return
      }

      if (payload && 'data' in payload) {
        setResult(payload.data)
      } else {
        setError('Unexpected response from image search.')
      }
    } catch {
      setError('Network error while searching by image. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = !loading && (file !== null || imageUrl.trim().length > 0)

  const modal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close modal"
              onClick={handleClose}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="bg-surface-raised border-border-strong rounded-editorial shadow-hard relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden border-2 text-neutral-50"
            >
              <div className="border-border-strong flex items-center justify-between border-b px-5 py-4">
                <div>
                  <p className="eyebrow">Visual Lookup</p>
                  <h2
                    id={titleId}
                    className="font-display text-lg font-bold tracking-tight text-neutral-50"
                  >
                    Search by Image
                  </h2>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={handleClose}
                  aria-label="Close modal"
                  className="text-on-surface-subtle hover:bg-neutral-800 hover:text-neutral-50 focus-visible:outline-focus rounded-editorial flex size-9 items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <IconX aria-hidden="true" className="size-5" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <section
                    aria-label="Image upload dropzone"
                    onDragOver={(event) => {
                      event.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`rounded-editorial border-2 border-dashed p-4 transition-colors ${
                      isDragging
                        ? 'border-brand-700 bg-brand-700/10'
                        : 'border-border-strong bg-neutral-950/50 hover:border-neutral-500'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                      aria-label="Upload anime screenshot or character image"
                    />

                    {file && previewUrl ? (
                      <div className="flex items-center gap-4">
                        <img
                          src={previewUrl}
                          alt={file.name}
                          className="border-border-strong rounded-editorial size-16 shrink-0 border object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-neutral-50">
                            {file.name}
                          </p>
                          <p className="text-on-surface-subtle text-xs">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearFile}
                          className="button-ghost px-3! py-1.5!"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-3 text-center">
                        <IconUpload
                          aria-hidden="true"
                          className="text-editorial-ink size-6"
                        />
                        <p className="text-sm text-neutral-200">
                          Drop an image here, or{' '}
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-editorial-ink font-semibold underline underline-offset-4 hover:cursor-pointer"
                          >
                            browse files
                          </button>
                        </p>
                        <p className="text-on-surface-subtle text-xs">
                          JPEG, PNG, or WebP
                        </p>
                      </div>
                    )}
                  </section>

                  <div className="flex items-center gap-3">
                    <span className="bg-border-strong h-px flex-1" />
                    <span className="font-label text-on-surface-subtle text-[11px] tracking-[0.2em] uppercase">
                      OR
                    </span>
                    <span className="bg-border-strong h-px flex-1" />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[1fr_13rem]">
                    <div>
                      <label
                        htmlFor={urlInputId}
                        className="font-label text-on-surface-subtle mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
                      >
                        Image URL
                      </label>
                      <div className="bg-neutral-950 border-border-strong focus-within:border-brand-700 rounded-editorial flex h-11 items-center gap-2 border px-3">
                        <IconLink
                          aria-hidden="true"
                          className="text-on-surface-subtle size-4 shrink-0"
                        />
                        <input
                          id={urlInputId}
                          type="url"
                          value={imageUrl}
                          onChange={handleUrlChange}
                          placeholder="https://example.com/frame.jpg"
                          className="min-w-0 flex-1 bg-transparent text-sm text-neutral-50 outline-none placeholder:text-on-surface-subtle"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={modeSelectId}
                        className="font-label text-on-surface-subtle mb-1.5 block text-[11px] tracking-[0.18em] uppercase"
                      >
                        Search Layer
                      </label>
                      <select
                        id={modeSelectId}
                        value={mode}
                        onChange={(event) =>
                          setMode(event.target.value as ImageSearchMode)
                        }
                        className="bg-neutral-950 border-border-strong focus:border-brand-700 rounded-editorial h-11 w-full border px-3 text-sm text-neutral-50 outline-none"
                      >
                        {MODE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {error ? (
                    <div
                      role="alert"
                      className="border-danger/60 bg-danger/15 rounded-editorial flex items-start gap-2.5 border px-3.5 py-2.5 text-sm text-neutral-100"
                    >
                      <IconAlertCircle
                        aria-hidden="true"
                        className="text-danger mt-0.5 size-4 shrink-0"
                      />
                      <span>{error}</span>
                    </div>
                  ) : null}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="button-primary h-11"
                    >
                      {loading ? (
                        <>
                          <IconLoader2
                            aria-hidden="true"
                            className="size-4 animate-spin"
                          />
                          <span>Searching…</span>
                        </>
                      ) : (
                        <span>Search Image</span>
                      )}
                    </button>
                  </div>
                </form>

                {result ? (
                  <div className="border-border-strong space-y-4 border-t pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label border-border-strong rounded-editorial border bg-neutral-950 px-2.5 py-1 text-[11px] tracking-[0.15em] text-neutral-100 uppercase">
                        Layer: {LAYER_LABELS[result.layer]}
                      </span>
                      {result.layer !== 'none' ? (
                        <span
                          className={`font-label rounded-editorial border px-2.5 py-1 text-[11px] tracking-[0.15em] uppercase ${
                            result.confident
                              ? 'border-brand-700 bg-brand-700/20 text-brand-300'
                              : 'border-border-strong bg-neutral-900 text-on-surface-subtle'
                          }`}
                        >
                          {result.confident
                            ? 'High confidence'
                            : 'Low confidence'}
                        </span>
                      ) : null}
                      {result.traceMoe ? (
                        <span className="text-on-surface-subtle text-xs">
                          {result.traceMoe.episode !== null
                            ? `Ep ${result.traceMoe.episode} · `
                            : ''}
                          {formatTimestamp(result.traceMoe.from)}–
                          {formatTimestamp(result.traceMoe.to)} ·{' '}
                          {Math.round(result.traceMoe.similarity * 100)}% match
                        </span>
                      ) : null}
                    </div>

                    {result.detections.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {result.detections.flatMap((detection) =>
                          detection.characters.map((char) => (
                            <span
                              key={`${detection.box.join(',')}-${char.work}-${char.character}`}
                              className="border-border-strong rounded-editorial border bg-neutral-950 px-2.5 py-1 text-xs text-neutral-200"
                            >
                              {char.character}
                              {char.work ? (
                                <span className="text-on-surface-subtle">
                                  {' '}
                                  · {char.work}
                                </span>
                              ) : null}
                            </span>
                          ))
                        )}
                      </div>
                    ) : null}

                    {result.llmHint &&
                    (result.llmHint.animeTitle ||
                      result.llmHint.characterName) ? (
                      <p className="text-on-surface-subtle text-xs">
                        Detected:{' '}
                        <span className="text-neutral-200">
                          {[
                            result.llmHint.animeTitle,
                            result.llmHint.characterName,
                          ]
                            .filter(Boolean)
                            .join(' — ')}
                        </span>
                      </p>
                    ) : null}

                    {result.candidateGroups ? (
                      <ImageSearchCandidates
                        key={result.feedbackToken ?? 'candidates'}
                        groups={result.candidateGroups}
                        token={result.feedbackToken}
                      />
                    ) : null}

                    {result.feedbackToken &&
                    result.results.length > 0 &&
                    !result.candidateGroups ? (
                      <ImageSearchFeedback
                        key={result.feedbackToken}
                        token={result.feedbackToken}
                      />
                    ) : null}

                    {result.candidateGroups ? null : result.results.length ===
                      0 ? (
                      <p className="text-on-surface-subtle py-4 text-center text-sm">
                        No matching anime found in catalog.
                      </p>
                    ) : (
                      <ul className="grid gap-3 sm:grid-cols-2">
                        {result.results.map((card) => (
                          <li key={card.malId}>
                            <a
                              href={`/anime/${card.malId}`}
                              className="bg-neutral-950 border-border-strong hover:border-brand-700 hover:shadow-hard-sm rounded-editorial flex items-center gap-3 border p-2.5 transition-all"
                            >
                              <img
                                src={card.imageUrl}
                                alt={card.altImageText || card.title}
                                className="rounded-editorial h-16 w-12 shrink-0 object-cover"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-semibold text-neutral-50">
                                  {card.title}
                                </p>
                                <div className="text-on-surface-subtle mt-1 flex items-center gap-2 text-xs">
                                  {card.year > 0 ? (
                                    <span>{card.year}</span>
                                  ) : null}
                                  {card.score !== null ? (
                                    <span className="flex items-center gap-1 text-neutral-200">
                                      <IconStar
                                        aria-hidden="true"
                                        className="text-editorial-ink size-3.5"
                                      />
                                      {card.score.toFixed(2)}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          </div>,
          document.body
        )
      : null

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search by image"
        title="Search by image"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="text-on-surface-subtle hover:text-editorial-ink hover:bg-neutral-800/60 focus-visible:outline-focus rounded-editorial flex size-9 shrink-0 items-center justify-center transition-colors hover:cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <IconCamera aria-hidden="true" className="size-5" />
      </button>
      {modal}
    </>
  )
}
