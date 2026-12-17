/**
 * Avatar and banner of the profile step, with their pickers.
 *
 * @module domains/user/components/onboarding-profile/images
 */
import type { ProfileImageKind } from '@user/utils/profile-image'
import type { Draft } from '@utils/form-draft'
import { createPicker } from './picker'
import type { ImagePick, ImagePicks } from './types'

const KINDS: readonly ProfileImageKind[] = ['avatar', 'banner']

/** A file cannot be kept over a reload. */
const withoutUploads = (picks: ImagePicks): ImagePicks =>
  Object.fromEntries(Object.entries(picks).filter(([, { file }]) => !file))

/** Shows the small copy at once and the full image when it is ready. */
const showImage = (image: HTMLImageElement, { src, thumb }: ImagePick) => {
  image.src = thumb ?? src
  if (!thumb) return
  const full = new Image()
  full.onload = () => {
    if (image.src === thumb) image.src = src
  }
  full.src = src
}

/** Connects each edit button, its picker and the image it changes. */
export const bindImages = (
  root: HTMLElement,
  picks: ImagePicks,
  draft: Draft<ImagePicks>,
  signal: AbortSignal
) => {
  const kept = draft.read()
  for (const kind of KINDS) {
    const image = root.querySelector<HTMLImageElement>(
      `[data-profile-image="${kind}"]`
    )
    const dialog = root.querySelector<HTMLElement>(
      `[data-image-picker="${kind}"]`
    )
    const edit = root.querySelector<HTMLElement>(`[data-edit-image="${kind}"]`)
    if (!image || !dialog || !edit) continue
    const saved = { src: image.getAttribute('src') ?? '' }
    // A suggested image has a key: it still has to be saved.
    const { key } = image.dataset
    if (key) picks[kind] = { key, ...saved }
    const keptPick = kept?.[kind]
    if (keptPick) {
      picks[kind] = keptPick
      showImage(image, keptPick)
    }

    const picker = createPicker({
      dialog,
      signal,
      onSave: (pick) => {
        picks[kind] = pick
        draft.write(withoutUploads(picks))
        showImage(image, pick)
      },
      onClose: () => edit.focus({ preventScroll: true }),
    })
    edit.addEventListener('click', () => picker.open(picks[kind] ?? saved), {
      signal,
    })
  }
}
