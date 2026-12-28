/**
 * Turns the hero's "Watch Now" into "Continue ep. N" from saved progress.
 *
 * @module domains/anime/components/anime-hero/continue
 * @remarks The page HTML is edge-cached and identical for everyone, so the
 * saved position is applied on the client.
 */
import { clientText } from '@shared/i18n/translate/client'
import { showContinueBar } from '@components/continue-bar/show'
import { loadAnimeResume } from '@search/components/hero-continue'

/** Applies the saved position to the hero link, if there is one. */
export const hydrateHeroContinue = async (): Promise<void> => {
  const link = document.querySelector<HTMLAnchorElement>('[data-hero-continue]')
  const malId = Number(link?.dataset.malId)
  if (!link || !malId) return
  const resume = await loadAnimeResume(malId)
  if (!resume || !link.isConnected) return
  link.href = `/anime/${malId}/episode/${resume.number}`
  const label = link.querySelector('[data-hero-continue-label]')
  if (label)
    label.textContent = clientText('Continue ep. {number}', {
      number: resume.number,
    })
  showContinueBar(link, resume.share)
}
