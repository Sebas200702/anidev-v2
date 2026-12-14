/**
 * The shared control bar every player uses: hero row, meta line, the kind's
 * own icons, then separator, gear and fullscreen fixed on the right.
 *
 * @module domains/player/__tests__/components/control-bar
 */
import { ControlBar, MetaLine } from '@player/components/ControlBar'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const render = (props: Partial<Parameters<typeof ControlBar>[0]> = {}) =>
  renderToStaticMarkup(
    <ControlBar
      hero={<span>HERO</span>}
      meta={{
        item: 'S01 · E07 — Like a Fairy Tale',
        summary: 'Audio JA / Sub ES',
      }}
      own={<button type="button">OWN</button>}
      onSettings={vi.fn()}
      onFullscreen={vi.fn()}
      {...props}
    />
  )

describe('ControlBar', () => {
  it('orders hero, meta, own icons, separator, gear and fullscreen', () => {
    const html = render()
    const order = [
      'HERO',
      'Like a Fairy Tale',
      'OWN',
      'data-bar-divider',
      'aria-label="Settings"',
      'aria-label="Fullscreen"',
    ]
    const positions = order.map((needle) => html.indexOf(needle))
    expect(positions.every((at) => at >= 0)).toBe(true)
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
  })

  it('marks the gear as opening a dialog and reflects it open', () => {
    const html = render({ isSettingsOpen: true })
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).toContain('aria-expanded="true"')
  })

  it('leaves fullscreen out when the kind has none', () => {
    expect(render({ onFullscreen: undefined })).not.toContain('Fullscreen')
  })
})

describe('MetaLine', () => {
  it('shows the item and the chosen settings summary', () => {
    const html = renderToStaticMarkup(
      <MetaLine item="Cap. 118 — Berserk" summary="ES / Doble página" />
    )
    expect(html).toContain('Cap. 118 — Berserk')
    expect(html).toContain('ES / Doble página')
  })

  it('lets a notice (skip, loading) take the summary place, highlighted', () => {
    const html = renderToStaticMarkup(
      <MetaLine
        item="E07"
        summary="1080p"
        notice="Opening · skip to 1:30"
        isNoticeAccent
      />
    )
    expect(html).toContain('Opening · skip to 1:30')
    expect(html).not.toContain('1080p')
    expect(html).toContain('text-editorial-ink')
  })
})
