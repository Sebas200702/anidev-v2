/**
 * The four pieces every settings view is built from (mockup "Patrones").
 *
 * @module domains/player/__tests__/components/settings-pieces
 */
import {
  SettingsOption,
  SettingsRow,
  SettingsSegmented,
  SettingsSwitch,
} from '@player/components/SettingsAside/pieces'
import { IconLanguage } from '@tabler/icons-react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

describe('SettingsRow', () => {
  it('always shows the chosen value, so the root reads without entering', () => {
    const html = renderToStaticMarkup(
      <SettingsRow
        icon={IconLanguage}
        label="Quality"
        value="Auto · now 1080p"
        onOpen={vi.fn()}
      />
    )
    expect(html).toContain('Quality')
    expect(html).toContain('Auto · now 1080p')
    expect(html).not.toContain('text-editorial-ink')
  })

  it('paints the value in the accent while something is on', () => {
    const html = renderToStaticMarkup(
      <SettingsRow
        icon={IconLanguage}
        label="Enhance"
        value="Balanced"
        isActive
        onOpen={vi.fn()}
      />
    )
    expect(html).toContain('text-editorial-ink')
  })
})

describe('SettingsOption', () => {
  it('marks the chosen option checked with its code chip', () => {
    const html = renderToStaticMarkup(
      <SettingsOption
        label="Japanese"
        hint="Original"
        code="JA"
        isChosen
        onPick={vi.fn()}
      />
    )
    expect(html).toContain('role="radio"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('JA')
    expect(html).toContain('tabler-icon-check')
  })

  it('keeps a disabled option visible and says why', () => {
    const html = renderToStaticMarkup(
      <SettingsOption
        label="Server 3"
        hint="Not available for this episode"
        isDisabled
        onPick={vi.fn()}
      />
    )
    expect(html).toContain('disabled=""')
    expect(html).toContain('Not available for this episode')
  })
})

describe('SettingsSegmented', () => {
  it('presses the current value among 2–4 short options', () => {
    const html = renderToStaticMarkup(
      <SettingsSegmented
        title="Skip opening"
        value="button"
        options={[
          ['never', 'Never'],
          ['button', 'Button'],
          ['auto', 'Auto'],
        ]}
        onChange={vi.fn()}
      />
    )
    expect(html).toContain('Skip opening')
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1)
    expect(html).toMatch(/aria-pressed="true"[^>]*>Button/)
  })
})

describe('SettingsSwitch', () => {
  it('is a switch with its hint', () => {
    const html = renderToStaticMarkup(
      <SettingsSwitch
        label="Pause on open"
        hint="Playback stops while you adjust."
        isOn
        onToggle={vi.fn()}
      />
    )
    expect(html).toContain('role="switch"')
    expect(html).toContain('aria-checked="true"')
    expect(html).toContain('Playback stops while you adjust.')
  })
})
