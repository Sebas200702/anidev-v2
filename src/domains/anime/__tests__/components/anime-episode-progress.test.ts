// @vitest-environment happy-dom
/**
 * @module domains/anime/__tests__/components/anime-episode-progress
 */
import { markResumeEpisode } from '@anime/components/anime-episodes/progress'
import { loadAnimeResume } from '@search/components/hero-continue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@search/components/hero-continue', () => ({
  loadAnimeResume: vi.fn(),
}))

const card = (number: number) =>
  `<a data-episode="${number}"><span data-continue-bar hidden><span data-continue-fill></span></span></a>`

describe('markResumeEpisode', () => {
  beforeEach(() => {
    document.body.innerHTML = `<ol data-episode-list data-mal-id="1">${card(4)}${card(5)}</ol>`
  })

  it('marks the episode to resume and fills its bar', async () => {
    vi.mocked(loadAnimeResume).mockResolvedValue({ number: 5, share: 0.4 })
    await markResumeEpisode()
    const [other, current] = document.querySelectorAll('a')
    expect(current.getAttribute('aria-current')).toBe('true')
    expect(current.querySelector('span')?.hidden).toBe(false)
    expect(current.querySelector('span span')?.getAttribute('style')).toContain(
      'width: 40%'
    )
    expect(other.hasAttribute('aria-current')).toBe(false)
  })

  it('leaves the list alone with nothing to resume', async () => {
    vi.mocked(loadAnimeResume).mockResolvedValue(null)
    await markResumeEpisode()
    expect(document.querySelector('[aria-current]')).toBeNull()
  })
})
