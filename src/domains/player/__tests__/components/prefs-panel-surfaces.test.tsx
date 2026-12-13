/**
 * Static-markup tests for the preferences panel.
 *
 * @module domains/player/__tests__/components/prefs-panel-surfaces
 */
import { PrefsPanelView } from '@player/components/PrefsPanel/PrefsPanelView'
import { SectionBody } from '@player/components/PrefsPanel/SectionBody'
import { DEFAULT_PREFS } from '@player/constants'
import { DEFAULT_VISUAL } from '@player/utils/manga-visual'
import type { PrefsSectionId } from '@player/utils/prefs-sections'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

const render = (section: PrefsSectionId, hasKeyboard = true) =>
  renderToStaticMarkup(
    <PrefsPanelView
      section={section}
      onSection={noop}
      onReset={noop}
      onClose={noop}
      hasKeyboard={hasKeyboard}
    >
      <SectionBody
        section={section}
        prefsProps={{ prefs: DEFAULT_PREFS, onChange: noop }}
        image={{ banner: 'unsupported', isEnabled: false, onOpen: noop }}
        reader={{
          fit: 'height',
          animation: 'slide',
          visual: DEFAULT_VISUAL,
          onFit: noop,
          onAnimation: noop,
          onVisual: noop,
        }}
      />
    </PrefsPanelView>
  )

describe('PrefsPanelView', () => {
  it('lists the five sections and marks the open one', () => {
    const html = render('playback')
    for (const label of [
      'Playback',
      'Subtitles',
      'Image',
      'Shortcuts',
      'Reader',
    ])
      expect(html).toContain(label)
    expect(html).toContain('aria-current="true"')
    expect(html).toContain('When returning to an episode')
    for (const label of [
      'Continue where I left off',
      'Always start over',
      'Ask',
    ])
      expect(html).toContain(label)
    expect(html).toContain('Reset section')
  })

  it('hides the shortcuts on touch-only devices', () => {
    expect(render('playback', false)).not.toContain('Shortcuts')
  })

  it('shows the device reason and the entry to the image panel', () => {
    const html = render('image')
    expect(html).toContain('cannot apply image filters')
    expect(html).toContain('Open image settings')
  })

  it('lists the shortcut keys and the reader fields', () => {
    expect(render('shortcuts')).toContain('Space')
    expect(render('reader')).toContain('Night filter')
  })
})
