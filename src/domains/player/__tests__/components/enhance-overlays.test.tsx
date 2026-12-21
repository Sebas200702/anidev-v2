import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { EnhanceStats } from '@player/services/enhance'
import { EnhanceOverlays } from '@player/components/EnhanceHost/EnhanceOverlays'

const stats: EnhanceStats = {
  fps: 23.6,
  videoFps: 24.2,
  latencyMs: 18.24,
  worstMs: 31,
  load: 44.1,
  source: '854×480',
  output: '1920×1080',
}

const render = (shown: EnhanceStats | null) =>
  renderToStaticMarkup(
    <EnhanceOverlays
      stats={shown}
      notice={null}
      onTurnOff={() => {}}
      onDismiss={() => {}}
    />
  )

describe('EnhanceOverlays stats chip', () => {
  it('renders nothing without a reading', () => {
    expect(render(null)).toBe('')
  })

  it('shows frame rates, latency, load and sizes', () => {
    const html = render(stats)
    expect(html).toContain('24 / 24 video')
    expect(html).toContain('18.2 ms · max 31.0')
    expect(html).toContain('44 %')
    expect(html).toContain('854×480 → 1920×1080')
  })

  it('never takes clicks and sits below the bars', () => {
    const html = render(stats)
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('data-enhance-readout')
    expect(html).toContain('aria-hidden')
  })
})
