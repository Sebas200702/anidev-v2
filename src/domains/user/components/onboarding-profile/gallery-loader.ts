/**
 * Lazy loader of the picker gallery.
 *
 * @module domains/user/components/onboarding-profile/gallery-loader
 */
import type { ProfileImageKind } from '@user/utils/profile-image'
import { fetchGallery, renderGallery } from './picker-gallery'

/**
 * Builds the options the first time the picker opens; retries after a failure.
 *
 * @returns A loader that resolves when the gallery is in the list
 */
export const createGalleryLoader = (
  list: HTMLElement | null,
  kind: ProfileImageKind | undefined,
  onError: () => void
) => {
  let gallery: Promise<void> | undefined
  return () => {
    if (!kind || !list) return
    gallery ??= (async () => {
      list.setAttribute('aria-busy', 'true')
      try {
        list.append(renderGallery(kind, await fetchGallery()))
        delete list.dataset.pickerLazy
      } catch {
        onError()
      } finally {
        gallery = undefined
        list.removeAttribute('aria-busy')
      }
    })()
    return gallery
  }
}
