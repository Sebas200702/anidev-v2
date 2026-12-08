import { describe, expect, it } from 'vitest'
import { resolveOverlayGradient } from '@components/overlay/gradient'

describe('resolveOverlayGradient', () => {
  it('builds a token gradient', () => {
    expect(
      resolveOverlayGradient({ direction: 'up', fromColor: 'surface' })
    ).toBe('linear-gradient(to top, var(--color-surface), transparent)')
  })

  it('neutralizes colors carrying CSS injection', () => {
    const css = resolveOverlayGradient({
      direction: 'up',
      fromColor: '#fff;background:url(//evil)',
      toColor: 'rgb(0,0,0);x:y',
      viaColor: 'red}a{b:c',
      viaInterval: '30%;x:y',
    })
    expect(css).not.toMatch(/[;{}]|url\(/)
  })
})
