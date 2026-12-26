/**
 * Marks the episode to resume on the Episodes tab.
 *
 * @module domains/anime/components/anime-episodes/progress
 * @remarks The page HTML is edge-cached and identical for everyone, so the
 * saved position is applied on the client.
 */
import { showContinueBar } from '@components/continue-bar/show'
import { loadAnimeResume } from '@search/components/hero-continue'

/** Sets `aria-current` and the progress line on the episode to resume. */
export const markResumeEpisode = async (): Promise<void> => {
  const list = document.querySelector<HTMLElement>('[data-episode-list]')
  const malId = Number(list?.dataset.malId)
  if (!list || !malId) return
  const resume = await loadAnimeResume(malId)
  const link = resume && list.querySelector(`[data-episode="${resume.number}"]`)
  if (!resume || !link?.isConnected) return
  link.setAttribute('aria-current', 'true')
  showContinueBar(link, resume.share)
}
