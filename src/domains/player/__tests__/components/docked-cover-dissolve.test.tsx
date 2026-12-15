// @vitest-environment happy-dom
/**
 * The docked lyric view shows both songs while they cross: the outgoing
 * cover and title dissolve out over the incoming ones, then leave.
 *
 * @module domains/player/__tests__/components/docked-cover-dissolve
 */
import { DockedCover } from '@player/components/LyricsStage/DockedCover'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let root: Root
let host: HTMLElement

beforeEach(() => {
  vi.useFakeTimers()
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

const titles = () =>
  [...host.querySelectorAll('[data-cover-title]')].map((el) => el.textContent)

describe('DockedCover dissolve', () => {
  it('keeps the outgoing song on screen for the crossfade, then drops it', () => {
    act(() => root.render(<DockedCover title="Big X" dissolveMs={6000} />))
    act(() => root.render(<DockedCover title="Cyborg 009" dissolveMs={6000} />))
    expect(titles()).toEqual(['Big X', 'Cyborg 009'])
    const leaving = host.querySelector('[data-cover-leaving]')
    expect(leaving?.getAttribute('aria-hidden')).toBe('true')

    act(() => vi.advanceTimersByTime(6100))
    expect(titles()).toEqual(['Cyborg 009'])
  })

  it('shows one song when nothing changed', () => {
    act(() => root.render(<DockedCover title="Big X" />))
    act(() => root.render(<DockedCover title="Big X" />))
    expect(titles()).toEqual(['Big X'])
  })
})
