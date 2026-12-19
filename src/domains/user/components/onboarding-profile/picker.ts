/**
 * Client controller of one {@link ImagePicker}.
 *
 * @module domains/user/components/onboarding-profile/picker
 */
import type { ProfileImageKind } from '@user/utils/profile-image'
import { isUploadable } from './helpers'
import { fetchGallery, renderGallery } from './picker-gallery'
import type { ImagePick } from './types'

const UPLOAD_KEY = 'upload'
const BAD_FILE = 'Use a JPG, PNG, WebP, AVIF or GIF under 5 MB.'
const GALLERY_FAILED = 'We could not load the gallery. Close and try again.'

interface PickerOptions {
  dialog: HTMLElement
  signal: AbortSignal
  onSave: (pick: ImagePick) => void
  /** Runs after it closes, saved or not. */
  onClose: () => void
}

export interface Picker {
  /** Opens it with the current image selected. */
  open: (current: ImagePick) => void
}

/**
 * Wires a picker.
 *
 * @returns A handle to open it
 */
export const createPicker = ({
  dialog,
  signal,
  onSave,
  onClose,
}: PickerOptions): Picker => {
  const find = <T extends HTMLElement>(name: string) =>
    dialog.querySelector<T>(`[data-picker-${name}]`)
  const getOptions = () => [
    ...dialog.querySelectorAll<HTMLElement>('[data-picker-option]'),
  ]
  const list = find('list')
  const lazyKind = list?.dataset.pickerLazy as ProfileImageKind | undefined
  let gallery: Promise<void> | undefined
  const preview = find<HTMLImageElement>('current')
  let draft: ImagePick | undefined
  let objectUrl: string | undefined

  const setText = (name: string, text = '') => {
    const element = find(name)
    if (element) element.textContent = text
  }

  const select = (pick: ImagePick) => {
    draft = pick
    // A saved image has no key, but it may come from the gallery.
    const options = getOptions()
    const option = options.find(({ dataset }) =>
      pick.file ? dataset.pickerOption === UPLOAD_KEY : dataset.src === pick.src
    )
    for (const item of options) {
      item.setAttribute('aria-pressed', String(item === option))
    }
    if (preview) preview.src = pick.thumb ?? pick.src
    setText('name', option?.dataset.name ?? 'Your current image')
    setText('from', option?.dataset.from)
    setText('error')
    return option
  }

  const close = () => {
    dialog.hidden = true
    onClose()
  }

  const onPick = (event: Event) => {
    const option = (event.target as Element).closest<HTMLElement>(
      '[data-picker-option]'
    )
    const { pickerOption: key, src } = option?.dataset ?? {}
    if (!key || !src) return
    if (key !== UPLOAD_KEY) {
      select({ key, src, thumb: option?.querySelector('img')?.src })
    } else if (upload) select({ file: upload, src })
  }

  let upload: File | undefined
  const onFile = (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!isUploadable(file)) return setText('error', BAD_FILE)
    upload = file
    objectUrl = URL.createObjectURL(file)
    find('upload')?.removeAttribute('hidden')
    const option = select({ file, src: objectUrl })
    option?.setAttribute('data-src', objectUrl)
    const image = option?.querySelector('img')
    if (image) image.src = objectUrl
    list?.scrollTo({ top: 0 })
  }

  list?.addEventListener('click', onPick, { signal })
  find('file')?.addEventListener('change', onFile, { signal })
  find('cancel')?.addEventListener('click', close, { signal })
  find('save')?.addEventListener(
    'click',
    () => {
      if (draft && (draft.key || draft.file)) onSave(draft)
      close()
    },
    { signal }
  )
  dialog.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') close()
    },
    { signal }
  )

  /** Builds the options the first time the picker opens; retries after a failure. */
  const loadGallery = () => {
    if (!lazyKind || !list) return
    gallery ??= (async () => {
      list.setAttribute('aria-busy', 'true')
      try {
        list.append(renderGallery(lazyKind, await fetchGallery()))
        list.removeAttribute('data-picker-lazy')
      } catch {
        setText('error', GALLERY_FAILED)
      } finally {
        gallery = undefined
        list.removeAttribute('aria-busy')
      }
    })()
    return gallery
  }

  return {
    open: (current) => {
      dialog.hidden = false
      const option = select(current)
      find('title')?.focus({ preventScroll: true })
      option?.scrollIntoView({ block: 'center' })
      if (!list?.hasAttribute('data-picker-lazy')) return
      void loadGallery()?.then(() => {
        if (list.hasAttribute('data-picker-lazy')) return
        select(draft ?? current)?.scrollIntoView({ block: 'center' })
      })
    },
  }
}
