// @vitest-environment happy-dom
import {
  ShortcutsSection,
  SubtitlesSection,
} from '@player/components/PrefsPanel/OtherSections'
import { DEFAULT_PREFS } from '@player/constants'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

let root: Root
let host: HTMLElement

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

describe('SubtitlesSection', () => {
  it('shows a sample line styled from the preferences', async () => {
    await act(async () =>
      root.render(<SubtitlesSection prefs={DEFAULT_PREFS} onChange={vi.fn()} />)
    )
    const sample = host.querySelector('[data-subtitle-sample] span')
    expect(sample?.textContent).toBe('This is how your subtitles look.')
    expect(host.textContent).toContain('YouTube subtitles are controlled')
  })

  it('merges a style change into the subtitle preferences', async () => {
    const onChange = vi.fn()
    await act(async () =>
      root.render(
        <SubtitlesSection prefs={DEFAULT_PREFS} onChange={onChange} />
      )
    )
    const control = host.querySelector<HTMLElement>(
      'button[aria-pressed=false], input[type=range], input[type=checkbox]'
    )
    await act(async () => {
      if (control instanceof HTMLInputElement && control.type === 'range') {
        const setter = Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value'
        )?.set
        setter?.call(control, control.max)
        control.dispatchEvent(new Event('input', { bubbles: true }))
      } else control?.click()
    })
    expect(onChange).toHaveBeenCalledOnce()
    const change = onChange.mock.calls[0]?.[0] as (
      p: typeof DEFAULT_PREFS
    ) => typeof DEFAULT_PREFS
    const next = change(DEFAULT_PREFS)
    expect(next.subtitles).not.toEqual(DEFAULT_PREFS.subtitles)
    expect(next.video).toBe(DEFAULT_PREFS.video)
  })
})

describe('ShortcutsSection', () => {
  it('lists the shortcut groups with their keys', async () => {
    await act(async () => root.render(<ShortcutsSection />))
    expect(host.querySelectorAll('section[aria-label]').length).toBeGreaterThan(
      0
    )
    expect(host.querySelectorAll('kbd').length).toBeGreaterThan(0)
  })

  it('shows the key the viewer chose instead of the default', async () => {
    const keys = { ...playerStore.getState().prefs.controls.keys, mute: 'q' }
    playerStore.setState((state) => ({
      prefs: { ...state.prefs, controls: { ...state.prefs.controls, keys } },
    }))
    await act(async () => root.render(<ShortcutsSection />))
    const shown = [...host.querySelectorAll('kbd')].map((k) => k.textContent)
    expect(shown).toContain('Q')
  })
})
