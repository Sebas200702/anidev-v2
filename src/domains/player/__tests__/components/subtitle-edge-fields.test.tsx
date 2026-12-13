// @vitest-environment happy-dom
/**
 * Unit tests for the subtitle edge controls.
 *
 * @module domains/player/__tests__/components/subtitle-edge-fields
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_SUBTITLE_STYLE } from '@player/constants'
import { SubtitleStyleFields } from '@player/components/SubtitleStylePanel/SubtitleStyleFields'
import type { SubtitleStyle } from '@player/types'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLElement
let root: Root
const onChange = vi.fn()
const mount = (style: SubtitleStyle) =>
  act(() => {
    root.render(<SubtitleStyleFields style={style} onChange={onChange} />)
  })
const press = (label: string, name: string) => {
  const group = [...host.querySelectorAll('fieldset')].find(
    (fieldset) => fieldset.querySelector('legend')?.textContent === label
  )
  const button = [...(group?.querySelectorAll('button') ?? [])].find(
    (item) => item.textContent === name
  )
  act(() => button?.click())
}

beforeEach(() => {
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  onChange.mockClear()
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe('edge controls', () => {
  it('turns the edge off and on through the Edge group', () => {
    mount(DEFAULT_SUBTITLE_STYLE)
    press('Edge', 'None')
    expect(onChange).toHaveBeenLastCalledWith({ outline: 'none' })
    press('Edge', 'Shadow')
    expect(onChange).toHaveBeenLastCalledWith({
      edge: 'shadow',
      outline: 'thin',
    })
  })

  it('restores a width when switching on from none', () => {
    mount({ ...DEFAULT_SUBTITLE_STYLE, outline: 'none' })
    expect(host.querySelector('[aria-label="Black edge"]')).toBeNull()
    press('Edge', 'Outline')
    expect(onChange).toHaveBeenLastCalledWith({
      edge: 'outline',
      outline: 'thin',
    })
  })

  it('changes width and colour with named controls', () => {
    mount(DEFAULT_SUBTITLE_STYLE)
    press('Edge width', 'Thick')
    expect(onChange).toHaveBeenLastCalledWith({ outline: 'thick' })
    act(() =>
      (host.querySelector('[aria-label="White edge"]') as HTMLElement).click()
    )
    expect(onChange).toHaveBeenLastCalledWith({ edgeColor: 'white' })
  })
})
