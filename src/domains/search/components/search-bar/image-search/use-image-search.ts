/**
 * State of the image-search dialog: input, request and result.
 *
 * @module domains/search/components/search-bar/image-search/use-image-search
 */
import type {
  ImageSearchMode,
  ImageSearchResult,
} from '@search/schemas/image-search-schema'
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { ACCEPTED_MIME_TYPES } from './constants'
import { navigateToResult } from './navigate-to-result'
import { submitImageSearch } from './submit-image-search'
import { useImageDrop } from './use-image-drop'

/** File/URL input, layer mode, request status and last result. */
export function useImageSearch() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [mode, setMode] = useState<ImageSearchMode>('auto')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ImageSearchResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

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

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) =>
    selectFile(event.target.files?.[0] ?? null)

  const onUrlChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    setImageUrl(value)
    if (value.trim().length > 0 && file) {
      setFile(null)
      resetFileInput()
    }
    if (error) setError(null)
  }

  const clearFile = () => {
    setFile(null)
    resetFileInput()
  }

  /** Runs one search; with a result `id` the user lands on its page (S26). */
  const run = async (input: { file: File | null; url: string }) => {
    setLoading(true)
    setError(null)
    const outcome = await submitImageSearch({ ...input, mode })
    if ('error' in outcome) setError(outcome.error)
    else if (outcome.id) {
      await navigateToResult(outcome.id).catch(() => setResult(outcome.result))
    } else setResult(outcome.result)
    setLoading(false)
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const url = imageUrl.trim()
    if (!file && !url) {
      setError('Upload an image or paste an image URL to search.')
      return
    }
    await run({ file, url })
  }

  const { isDragging, handlers: dropHandlers } = useImageDrop({
    onFile: (dropped) => {
      setFile(dropped)
      setImageUrl('')
      void run({ file: dropped, url: '' })
    },
    onReject: setError,
  })

  return {
    file,
    previewUrl,
    imageUrl,
    mode,
    setMode,
    isDragging,
    dropHandlers,
    loading,
    error,
    result,
    fileInputRef,
    canSubmit: !loading && (file !== null || imageUrl.trim().length > 0),
    onFileChange,
    onUrlChange,
    clearFile,
    onSubmit,
  }
}
