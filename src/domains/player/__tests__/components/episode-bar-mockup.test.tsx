/**
 * Static-markup tests for the episode bar details of the episode mockup.
 *
 * @module domains/player/__tests__/components/episode-bar-mockup
 */
import { EpisodeDockBarView } from '@player/components/EpisodeDockBar'
import { QualityMenuContent } from '@player/components/EpisodeDockBar/SimpleMenus'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('EpisodeDockBarView icon group', () => {
  const html = renderToStaticMarkup(
    <EpisodeDockBarView {...episodeBarFixture} />
  )

  it('has the queue toggle and an icon-only subtitle style ticket', () => {
    expect(html).toContain('aria-label="Queue"')
    expect(html).toContain('aria-label="Subtitle style"')
    expect(html).not.toContain('Subtitles <b')
  })
})

describe('QualityMenuContent', () => {
  const props = {
    heights: [1080, 720],
    quality: 'auto' as const,
    onSelect: vi.fn(),
  }

  it('has the heading, the Automatic row and the closest-quality note', () => {
    const html = renderToStaticMarkup(<QualityMenuContent {...props} />)
    expect(html).toContain('Quality')
    expect(html).toContain('Automatic')
    expect(html).toContain('closest one')
    expect(html).not.toContain('Remember my choice')
  })

  it('shows the Auto / Max / Fixed strip with the saved rule pressed', () => {
    const html = renderToStaticMarkup(
      <QualityMenuContent {...props} remembered="max" onRemember={vi.fn()} />
    )
    expect(html).toContain('Remember my choice')
    expect(html).toMatch(/aria-pressed="true"[^>]*>Max</)
  })
})
