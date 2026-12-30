/**
 * State of the image search: input, request and navigation to the results.
 *
 * @module domains/search/components/search-bar/image-search/use-image-search
 * @remarks
 * No layer selector: the server runs its default cascade. A successful search
 * opens the results in the search page (`imageSearchHref`, S27).
 */
import { clientText } from '@shared/i18n/translate/client'
import { imageSearchHref } from '@search/utils/search-url/build-path'
import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { ACCEPTED_MIME_TYPES } from './constants'
import { navigateToHref } from './navigate-to-result'
import { searchAndNavigate } from './panel-logic'
import { makeThumbnail, saveThumbnail } from './thumbnail-store'
import { submitImageSearch } from './submit-image-search'
import { useImageDrop } from './use-image-drop'

const DEPS = {
  submit: submitImageSearch,
  navigate: navigateToHref,
  href: imageSearchHref,
}

/** File/URL input, request status and the search action. */
export function useImageSearch() {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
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

  /** Runs one search and opens its results page. */
  const run = useCallback(async (input: { file: File | null; url: string }) => {
    setLoading(true)
    setError(null)
    const outcome = await searchAndNavigate(input, {
      ...DEPS,
      saveThumbnail: async (id) => {
        const thumb = input.file ? await makeThumbnail(input.file) : null
        if (thumb) saveThumbnail(id, thumb)
      },
    })
    if ('error' in outcome) setError(outcome.error)
    setLoading(false)
  }, [])

  /** Takes an image (drop, paste or picker) and searches it at once. */
  const searchFile = useCallback(
    (candidate: File) => {
      setFile(candidate)
      setImageUrl('')
      void run({ file: candidate, url: '' })
    },
    [run]
  )

  const selectFile = (candidate: File | null) => {
    if (!candidate) return
    if (!ACCEPTED_MIME_TYPES.has(candidate.type)) {
      setError(clientText('Please select a JPEG, PNG, or WebP image.'))
      return
    }
    setError(null)
    setFile(candidate)
    setImageUrl('')
  }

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

  /** Searches the current file or link. */
  const submit = () => run({ file, url: imageUrl })

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    await submit()
  }

  const { isDragging, handlers: dropHandlers } = useImageDrop({
    onFile: searchFile,
    onReject: setError,
  })

  return {
    file,
    previewUrl,
    imageUrl,
    isDragging,
    dropHandlers,
    loading,
    error,
    fileInputRef,
    canSubmit: !loading && (file !== null || imageUrl.trim().length > 0),
    onFileChange: (event: ChangeEvent<HTMLInputElement>) =>
      selectFile(event.target.files?.[0] ?? null),
    onUrlChange,
    clearFile,
    submit,
    onSubmit,
    searchFile,
    reject: setError,
  }
}
