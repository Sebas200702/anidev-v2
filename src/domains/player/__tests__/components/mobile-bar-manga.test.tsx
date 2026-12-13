/**
 * The mobile bar of a manga chapter pages instead of playing (FIG. 29).
 *
 * @module domains/player/__tests__/components/mobile-bar-manga
 */
import { MobileBarView } from '@player/components/MobileBar/MobileBarView'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const props = {
  title: 'Houseki no Kuni',
  subtitle: 'Ch. 61 · 12 / 48',
  thumb: 'portrait' as const,
  status: 'paused' as const,
  progress: 0.25,
  onToggle: vi.fn(),
  onNext: vi.fn(),
  onQueue: vi.fn(),
  onClose: vi.fn(),
}

describe('MobileBarView reader variant', () => {
  it('has page controls and no play/pause or queue button', () => {
    const html = renderToStaticMarkup(
      <MobileBarView {...props} variant="reader" onPrevious={vi.fn()} />
    )
    expect(html).toContain('aria-label="Previous page"')
    expect(html).toContain('aria-label="Next page"')
    expect(html).toContain('aria-label="Close player"')
    expect(html).not.toContain('aria-label="Play"')
    expect(html).not.toContain('aria-label="Pause"')
    expect(html).not.toContain('View queue')
    expect(html).toContain('Ch. 61 · 12 / 48')
  })

  it('keeps play/pause and the queue for media', () => {
    const html = renderToStaticMarkup(<MobileBarView {...props} />)
    expect(html).toContain('aria-label="Play"')
    expect(html).toContain('View queue')
  })
})
