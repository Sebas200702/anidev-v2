import { describe, expect, it } from 'vitest'
import { DEFAULT_PREFS, DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { sanitizePrefs } from '@player/services/persistence'
import {
  closePrefsPanel,
  openPrefsPanel,
  prefsPanelStore,
} from '@player/services/prefs-panel'
import { decideAutoSkip, isSkipButtonShown } from '@player/utils/skip-policy'
import {
  PREFS_SECTIONS,
  resetSection,
  SHORTCUT_GROUPS,
} from '@player/utils/prefs-sections'

describe('prefs wiring', () => {
  it('keeps a valid skip mode and falls back on anything else', () => {
    const stored = sanitizePrefs({ video: { skipSegments: 'auto' } })
    expect(stored.video.skipSegments).toBe('auto')
    expect(sanitizePrefs({ video: { skipSegments: 'always' } }).video).toEqual(
      DEFAULT_PREFS.video
    )
    expect(
      sanitizePrefs({ video: { skipSegments: 4 } }).video.skipSegments
    ).toBe('button')
  })

  it('opens on a section and ignores an unknown one', () => {
    openPrefsPanel('subtitles')
    expect(prefsPanelStore.getState()).toEqual({
      isOpen: true,
      section: 'subtitles',
    })
    closePrefsPanel()
    expect(prefsPanelStore.getState().isOpen).toBe(false)
    openPrefsPanel('nope' as never)
    expect(prefsPanelStore.getState().section).toBe(PREFS_SECTIONS[0]?.id)
    closePrefsPanel()
  })
})

describe('resetSection', () => {
  const changed = {
    ...DEFAULT_PREFS,
    volume: 0.3,
    crossfadeSeconds: 8,
    floatOnScroll: true,
    previewOnHover: false,
    video: {
      ...DEFAULT_PREFS.video,
      resume: 'ask' as const,
      skipSegments: 'auto' as const,
    },
    subtitles: { ...DEFAULT_SUBTITLE_STYLE, size: 150 },
    mini: { ...DEFAULT_PREFS.mini, snap: 'free' as const },
  }

  it('resets the playback section but keeps volume and subtitles', () => {
    const next = resetSection(changed, 'playback')
    expect(next.video).toEqual(DEFAULT_PREFS.video)
    expect(next.crossfadeSeconds).toBe(0)
    expect(next.floatOnScroll).toBe(false)
    expect(next.previewOnHover).toBe(DEFAULT_PREFS.previewOnHover)
    expect(next.mini.snap).toBe('corners')
    expect(next.volume).toBe(0.3)
    expect(next.subtitles.size).toBe(150)
  })

  it('resets only the subtitle style', () => {
    const next = resetSection(changed, 'subtitles')
    expect(next.subtitles).toEqual(DEFAULT_SUBTITLE_STYLE)
    expect(next.crossfadeSeconds).toBe(8)
  })

  it('leaves the other sections untouched', () => {
    expect(resetSection(changed, 'shortcuts')).toBe(changed)
  })
})

describe('skip policy', () => {
  it('skips once per segment, only in auto mode', () => {
    expect(decideAutoSkip('auto', 'op:0', undefined)).toBe(true)
    expect(decideAutoSkip('auto', 'op:0', 'op:0')).toBe(false)
    expect(decideAutoSkip('auto', undefined, undefined)).toBe(false)
    expect(decideAutoSkip('button', 'op:0', undefined)).toBe(false)
    expect(decideAutoSkip('never', 'op:0', undefined)).toBe(false)
  })

  it('shows the button except when the viewer chose never', () => {
    expect(isSkipButtonShown('never')).toBe(false)
    expect(isSkipButtonShown('button')).toBe(true)
    expect(isSkipButtonShown('auto')).toBe(true)
  })
})

describe('shortcut list', () => {
  it('has named, non-empty groups', () => {
    expect(SHORTCUT_GROUPS.length).toBeGreaterThan(0)
    for (const group of SHORTCUT_GROUPS) {
      expect(group.rows.length).toBeGreaterThan(0)
      for (const row of group.rows) expect(row.keys.length).toBeGreaterThan(0)
    }
  })
})
