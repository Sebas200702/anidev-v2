/**
 * Static-markup tests for the cast button and the cast scrim.
 *
 * @module domains/player/__tests__/components/cast-surfaces
 */
import { CastButtonView } from '@player/components/CastButton'
import { CastStageView } from '@player/components/CastStage'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const noop = () => undefined

describe('CastButtonView', () => {
  it('is hidden when no device can be reached', () => {
    expect(
      renderToStaticMarkup(
        <CastButtonView phase="unavailable" onPress={noop} />
      )
    ).toBe('')
  })

  it('offers the cast action when a device is available', () => {
    const html = renderToStaticMarkup(
      <CastButtonView phase="available" onPress={noop} />
    )
    expect(html).toContain('aria-label="Cast"')
    expect(html).toContain('aria-pressed="false"')
  })

  it('names the TV while casting and marks the button pressed', () => {
    const html = renderToStaticMarkup(
      <CastButtonView phase="connected" device="Living room" onPress={noop} />
    )
    expect(html).toContain('aria-label="Casting to Living room"')
    expect(html).toContain('aria-pressed="true"')
  })
})

describe('CastStageView', () => {
  it('says where it plays and offers the way back, in product language', () => {
    const html = renderToStaticMarkup(
      <CastStageView label="Playing on Living room" onStop={noop} />
    )
    expect(html).toContain('Playing on Living room')
    expect(html).toContain('Stop casting')
    expect(html).not.toMatch(/api|chromecast sdk|token|provider/i)
  })
})
