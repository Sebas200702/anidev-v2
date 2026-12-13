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
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

const mount = async (visual: VisualSettings) => {
  const onVisual = vi.fn()
  await act(async () => {
    root.render(<SettingsDisplayGroups visual={visual} onVisual={onVisual} />)
  })
  return onVisual
}
const button = (text: string) =>
  [...host.querySelectorAll('button')].find(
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
    expect(host.querySelector('input[aria-label="Night intensity"]')).toBeNull()
  })

  it('drives the intensity', async () => {
    const onVisual = await mount({ ...DEFAULT_VISUAL, nightFilter: true })
    const slider = host.querySelector<HTMLInputElement>(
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
      root.render(
        <PageImage
          page={{ index: 0, url: '/p.webp' }}
          filter="none"
          cropScale={1.14}
          onSize={() => {}}
        />
      )
    })
    const style = host.querySelector('img')?.getAttribute('style') ?? ''
    expect(style).toContain('scale(1.14)')
  })
})
