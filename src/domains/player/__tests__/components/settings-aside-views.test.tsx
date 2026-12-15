/**
 * Image enhancement and playback as aside levels: the aside's radio
 * options, switches and segments, and a way into fine-tuning.
 *
 * @module domains/player/__tests__/components/settings-aside-views
 */
import { EnhanceView } from '@player/components/SettingsAside/views/EnhanceView'
import { PlaybackView } from '@player/components/SettingsAside/views/PlaybackView'
import { DEFAULT_PREFS } from '@player/constants'
import { enhanceTicketFixture } from '@player/fixtures/enhance'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('EnhanceView', () => {
  it('lists Off and the presets as choices and leads into fine-tuning', () => {
    const html = renderToStaticMarkup(
      <EnhanceView
        menu={enhanceTicketFixture.menu}
        onChoose={vi.fn()}
        onTune={vi.fn()}
      />
    )
    expect(html).toContain('role="radiogroup"')
    expect(html).toMatch(/role="radio" aria-checked="true"[\s\S]*Off/)
    expect(html).toContain('Fine-tune')
  })
})

describe('PlaybackView', () => {
  it('edits the playback preferences with switches, segments and choices', () => {
    const html = renderToStaticMarkup(
      <PlaybackView prefs={DEFAULT_PREFS} onChange={vi.fn()} />
    )
    expect(html).toContain('role="switch"')
    expect(html).toContain('Skip opening / ending')
    expect(html).toContain('Continue where I left off')
    expect(html).toContain('type="range"')
  })
})
