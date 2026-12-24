/**
 * The shared control bar: one row (hero, time, timeline, end time, the
 * kind's icons with the gear where its figure puts it, fullscreen last),
 * the meta line below, notices on the frame.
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
      position="12:48"
      duration="24:00"
      timeline={<span>TRACK</span>}
      transport={<button type="button">PREV</button>}
      beforeGear={<button type="button">LYRICS</button>}
      afterGear={<button type="button">CAST</button>}
      meta={{
        item: 'S01 · E07 — Like a Fairy Tale',
        summary: 'Audio JA / Sub ES',
      }}
      onSettings={vi.fn()}
      onFullscreen={vi.fn()}
      {...props}
    />
  )

const inOrder = (html: string, needles: string[]) => {
  const at = needles.map((needle) => html.indexOf(needle))
  return (
    at.every((index) => index >= 0) &&
    [...at].sort((a, b) => a - b).join() === at.join()
  )
}

describe('ControlBar', () => {
  it('draws one row: hero, times, track, transport, separator, gear, fullscreen', () => {
    expect(
      inOrder(render(), [
        'HERO',
        '12:48',
        'TRACK',
        'PREV',
        'data-bar-divider',
        'LYRICS',
        'aria-label="Settings"',
        'CAST',
        'aria-label="Fullscreen"',
        'Like a Fairy Tale',
      ])
    ).toBe(true)
  })

  it('reads 12:48 / 24:00 where the bar is narrow', () => {
    expect(render()).toMatch(
      /12:48<span class="[^"]*@2xl:hidden[^"]*"> \/ 24:00/
    )
  })

  it('marks the gear as opening a dialog, styled and turned when open', () => {
    const html = render({ isSettingsOpen: true })
    expect(html).toContain('aria-haspopup="dialog"')
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('group-aria-expanded:rotate-30')
  })

  it('leaves fullscreen out when the kind has none, and renames it', () => {
    expect(render({ onFullscreen: undefined })).not.toContain('Fullscreen')
    expect(render({ fullscreenLabel: 'Immersive mode' })).toContain(
      'aria-label="Immersive mode"'
    )
  })

  it('announces a notice instead of putting it in the meta line', () => {
    const html = render({ notice: 'Paused' })
    expect(html).toContain('<output')
    expect(html).toContain('Audio JA / Sub ES')
  })
})

describe('MetaLine', () => {
  it('shows the item and the right side', () => {
    const html = renderToStaticMarkup(
      <MetaLine item="Cap. 118 — Berserk" summary="ES / Double page" />
    )
    expect(html).toContain('Cap. 118 — Berserk')
    expect(html).toContain('ES / Double page')
  })
})
