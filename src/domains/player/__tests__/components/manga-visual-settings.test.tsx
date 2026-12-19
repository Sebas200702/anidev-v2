// @vitest-environment happy-dom
/**
 * Crop strength and night intensity controls, and their effect on a page.
 *
 * @module domains/player/__tests__/components/manga-visual-settings
 */
import { PageImage } from '@player/components/MangaReader/PageImage'
import { SettingsDisplayGroups } from '@player/components/MangaReader/SettingsDisplayGroups'
import { DEFAULT_VISUAL } from '@player/utils/manga-visual'
import type { VisualSettings } from '@player/utils/manga-visual'
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createReactRoot } from '@player/__tests__/helpers/react-root'

const ui = createReactRoot()

const mount = async (visual: VisualSettings) => {
  const onVisual = vi.fn()
  await act(async () => {
    ui.root.render(
      <SettingsDisplayGroups visual={visual} onVisual={onVisual} />
    )
  })
  return onVisual
}
const button = (text: string) =>
  [...ui.host.querySelectorAll('button')].find(
    (el) => el.textContent?.trim() === text
  )

describe('crop strength', () => {
  it('is only offered while margins are cropped', async () => {
    await mount(DEFAULT_VISUAL)
    expect(button('Strong')).toBeUndefined()
  })

  it('marks the current strength and changes it', async () => {
    const onVisual = await mount({ ...DEFAULT_VISUAL, cropMargins: true })
    expect(button('Auto')?.getAttribute('aria-pressed')).toBe('true')
    await act(async () => button('Strong')?.click())
    expect(onVisual).toHaveBeenCalledWith({ cropStrength: 'strong' })
  })
})

describe('night intensity', () => {
  it('is only offered while the night filter is on', async () => {
    await mount(DEFAULT_VISUAL)
    expect(
      ui.host.querySelector('input[aria-label="Night intensity"]')
    ).toBeNull()
  })

  it('drives the intensity', async () => {
    const onVisual = await mount({ ...DEFAULT_VISUAL, nightFilter: true })
    const slider = ui.host.querySelector<HTMLInputElement>(
      'input[aria-label="Night intensity"]'
    )
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set?.call(slider, '70')
      slider?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(onVisual).toHaveBeenCalledWith({ nightIntensity: 70 })
  })
})

describe('cropped page', () => {
  it('scales the image by the given factor', async () => {
    await act(async () => {
      ui.root.render(
        <PageImage
          page={{ index: 0, url: '/p.webp' }}
          filter="none"
          cropScale={1.14}
          onSize={() => {}}
        />
      )
    })
    const style = ui.host.querySelector('img')?.getAttribute('style') ?? ''
    expect(style).toContain('scale(1.14)')
  })
})
