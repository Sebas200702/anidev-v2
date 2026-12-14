/**
 * Static-markup tests for the episode bar details of the episode mockup.
 *
 * @module domains/player/__tests__/components/episode-bar-mockup
 */
import { EpisodeDockBarView } from '@player/components/EpisodeDockBar'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('EpisodeDockBarView icon group', () => {
  const html = renderToStaticMarkup(
    <EpisodeDockBarView {...episodeBarFixture} />
  )

  it('orders the icons as the episode figure: transport, gear, PiP, fullscreen', () => {
    const order = [
      'Previous',
      'Next',
      'Settings',
      'Picture in picture',
      'Fullscreen',
    ]
    const at = order.map((label) => html.indexOf(`aria-label="${label}"`))
    expect(at.every((index) => index >= 0)).toBe(true)
    expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(html).not.toContain('aria-label="Queue"')
  })
})
