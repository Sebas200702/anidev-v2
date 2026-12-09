/**
 * Dub-language picker of the full cast list.
 *
 * @module domains/anime/components/anime-cast/script
 * @remarks
 * Each card renders one voice block per language (`data-cast-voice`); a
 * chip (`data-cast-language`) shows its language's block in every card of
 * the same `[data-cast]` list and hides the rest. One delegated listener
 * covers lists swapped in later by the lazy detail tabs.
 */

const CAST_SELECTOR = '[data-cast]'
const LANGUAGE_SELECTOR = '[data-cast-language]'
const VOICE_SELECTOR = '[data-cast-voice]'

const showLanguage = (cast: HTMLElement, languageId: string) => {
  for (const chip of cast.querySelectorAll<HTMLElement>(LANGUAGE_SELECTOR)) {
    const isActive = chip.dataset.castLanguage === languageId
    chip.setAttribute('aria-pressed', String(isActive))
  }
  for (const voice of cast.querySelectorAll<HTMLElement>(VOICE_SELECTOR)) {
    voice.hidden = voice.dataset.castVoice !== languageId
  }
}

const onClick = (event: MouseEvent) => {
  if (!(event.target instanceof Element)) return
  const chip = event.target.closest<HTMLElement>(LANGUAGE_SELECTOR)
  const cast = chip?.closest<HTMLElement>(CAST_SELECTOR)
  const languageId = chip?.dataset.castLanguage
  if (!cast || !languageId) return
  showLanguage(cast, languageId)
}

let disposeCurrent: (() => void) | undefined

/**
 * Installs one delegated listener for every cast language picker.
 *
 * @remarks
 * Idempotent: a second call replaces the first listener, so the component
 * script and the detail tab bar can both call it.
 *
 * @returns A disposer that removes the listener
 */
export const initCastLanguages = (): (() => void) => {
  disposeCurrent?.()
  document.addEventListener('click', onClick)
  const dispose = () => document.removeEventListener('click', onClick)
  disposeCurrent = dispose
  return dispose
}
