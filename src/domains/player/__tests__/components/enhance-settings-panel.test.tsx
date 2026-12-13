// @vitest-environment happy-dom
/**
 * Enhance settings panel: portal dialog, closing gestures and the handlers
 * wired into the settings view.
 *
 * @module domains/player/__tests__/components/enhance-settings-panel
 */
import { EnhanceSettingsPanel } from '@player/components/EnhanceSettings/EnhanceSettingsPanel'
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import { act } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '../helpers/mount'

const m = vi.hoisted(() => ({
  isOpen: true,
  closeEnhancePanel: vi.fn(),
  loadCapabilities: vi.fn(),
  updateEnhanceSettings: vi.fn(),
  applyPanelChange: vi.fn((current: object, change: object) => ({
    ...current,
    ...change,
  })),
  viewProps: undefined as
    | Record<string, (...a: unknown[]) => unknown>
    | undefined,
}))
vi.mock('@player/services/enhance', () => ({
  closeEnhancePanel: m.closeEnhancePanel,
  loadCapabilities: m.loadCapabilities,
  updateEnhanceSettings: m.updateEnhanceSettings,
  useEnhanceCaps: () => ({ status: 'ready' }),
  useEnhancePanelOpen: () => m.isOpen,
}))
vi.mock('@player/stores/use-player-store', () => ({
  usePlayerStore: (select: (state: unknown) => unknown) =>
    select({ prefs: { enhance: { preset: 'balanced' } } }),
}))
vi.mock('@player/utils/enhance-menu', () => ({
  applyPanelChange: m.applyPanelChange,
  bannerStateOf: () => 'ok',
}))
vi.mock('@player/components/EnhanceSettings/EnhanceSettingsView', () => ({
  EnhanceSettingsView: (props: Record<string, never>) => {
    m.viewProps = props
    return <button type="button">first</button>
  },
}))

const dialog = () => document.querySelector('[role="dialog"]')
const backdrop = () => dialog()?.parentElement as HTMLElement

/** Runs the updater passed to `updateEnhanceSettings` over `current`. */
const lastUpdate = (current: object) =>
  m.updateEnhanceSettings.mock.calls.at(-1)?.[0](current)

beforeEach(() => {
  vi.clearAllMocks()
  m.isOpen = true
})

describe('EnhanceSettingsPanel', () => {
  it('renders nothing while closed', () => {
    m.isOpen = false
    mount(<EnhanceSettingsPanel />)
    expect(dialog()).toBeNull()
  })

  it('opens a modal dialog, loads capabilities and focuses its first button', () => {
    mount(<EnhanceSettingsPanel />)
    expect(dialog()?.getAttribute('aria-modal')).toBe('true')
    expect(m.loadCapabilities).toHaveBeenCalledOnce()
    expect(document.activeElement?.textContent).toBe('first')
  })

  it('closes on Escape and on a backdrop press, not on inner presses', () => {
    mount(<EnhanceSettingsPanel />)
    act(() => {
      dialog()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', bubbles: true })
      )
      dialog()?.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })
    expect(m.closeEnhancePanel).not.toHaveBeenCalled()

    act(() => {
      dialog()?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
    })
    act(() => {
      backdrop().dispatchEvent(new Event('pointerdown', { bubbles: true }))
    })
    expect(m.closeEnhancePanel).toHaveBeenCalledTimes(2)
  })

  it('wires the view handlers to the settings updater', () => {
    mount(<EnhanceSettingsPanel />)
    const props = m.viewProps as NonNullable<typeof m.viewProps>

    props.onTune({ strength: 2 })
    expect(lastUpdate({ strength: 1 })).toEqual({ strength: 2 })

    props.onPreset('sharp')
    expect(lastUpdate({ preset: 'balanced' })).toEqual({ preset: 'sharp' })

    props.onToggle({ isEnabled: true })
    expect(lastUpdate({ isEnabled: false, keep: 1 })).toEqual({
      isEnabled: true,
      keep: 1,
    })

    props.onReset()
    expect(lastUpdate({ preset: 'x' })).toBe(DEFAULT_FILTER_SETTINGS)

    props.onRecheck()
    expect(m.loadCapabilities).toHaveBeenLastCalledWith(true)

    props.onClose()
    expect(m.closeEnhancePanel).toHaveBeenCalledOnce()
  })
})
