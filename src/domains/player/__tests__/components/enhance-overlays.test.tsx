import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EnhanceOverlays } from '../../components/EnhanceHost/EnhanceOverlays'

const render = (frameMs: number | null) =>
  renderToStaticMarkup(
    <EnhanceOverlays
      frameMs={frameMs}
      droppedFrames={301}
      notice={null}
      onTurnOff={() => {}}
      onDismiss={() => {}}
    />
  )

describe('EnhanceOverlays stats chip', () => {
  it('renders nothing without a reading', () => {
    expect(render(null)).toBe('')
  })

  it('reads in English', () => {
    const html = render(0.24)
    expect(html).toContain('Smoothness 0.2 ms · Dropped 301')
    expect(html).not.toMatch(/fluidez|perdidos/i)
  })

  it('never takes clicks and sits below the bars', () => {
    const html = render(1)
    expect(html).toContain('pointer-events-none')
    expect(html).toContain('data-enhance-readout')
    expect(html).toContain('aria-hidden')
  })
})
