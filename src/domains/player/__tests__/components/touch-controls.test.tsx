// @vitest-environment happy-dom
/**
 * Touch controls over the fullscreen picture: a tap shows or hides them and
 * never pauses; a double tap on a side seeks.
 *
 * @module domains/player/__tests__/components/touch-controls
 */
import { TouchControls } from '@player/components/TouchControls'
import type { TouchControlsProps } from '@player/components/TouchControls'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const onToggle = vi.fn()
const onSeek = vi.fn()
const onExit = vi.fn()
let root: Root
let host: HTMLElement

const render = (props: Partial<TouchControlsProps> = {}) =>
  act(async () =>
    root.render(
      <TouchControls
        title="E07 — Title"
        status="playing"
        position={100}
        duration={1000}
        onToggle={onToggle}
        onSeek={onSeek}
        onExit={onExit}
        {...props}
      />
    )
  )
const wait = (ms: number) =>
  act(async () => void (await vi.advanceTimersByTimeAsync(ms)))
const surface = () =>
  host.querySelector<HTMLElement>('[data-touch-surface]') as HTMLElement
const tap = (clientX: number) =>
  act(async () => {
    surface().dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX, detail: 1 })
    )
  })
const isHidden = () =>
  host.querySelector<HTMLElement>('[data-touch-top]')?.dataset.hidden === 'true'

beforeEach(async () => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await render()
  surface().getBoundingClientRect = () =>
    ({ left: 0, width: 900 }) as unknown as DOMRect
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.useRealTimers()
})

describe('TouchControls', () => {
  it('a tap hides and shows the controls without pausing', async () => {
    expect(isHidden()).toBe(false)
    await tap(450)
    await wait(300)
    expect(isHidden()).toBe(true)
    await tap(450)
    await wait(300)
    expect(isHidden()).toBe(false)
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('hides by itself while playing, and stays while paused or held', async () => {
    await wait(4000)
    expect(isHidden()).toBe(true)
    await render({ status: 'paused' })
    await wait(8000)
    expect(isHidden()).toBe(false)
    await render({ isHeld: true })
    await wait(8000)
    expect(isHidden()).toBe(false)
  })

  it('an open panel shows the controls even after a tap hid them', async () => {
    await render({ status: 'paused' })
    await tap(450)
    await wait(300)
    expect(isHidden()).toBe(true)
    await render({ status: 'paused', isHeld: true })
    expect(isHidden()).toBe(false)
  })

  it('a double tap on a side seeks ten seconds and more taps keep seeking', async () => {
    await tap(850)
    await tap(850)
    expect(onSeek).toHaveBeenLastCalledWith(110)
    await render({ position: 110 })
    await tap(850)
    expect(onSeek).toHaveBeenLastCalledWith(120)
    await wait(2000)
    await tap(50)
    await tap(50)
    expect(onSeek).toHaveBeenLastCalledWith(100)
    expect(onToggle).not.toHaveBeenCalled()
  })

  it('the center button is what toggles playback', async () => {
    const pause = host.querySelector<HTMLElement>('[aria-label="Pause"]')
    await act(async () => pause?.click())
    expect(onToggle).toHaveBeenCalledOnce()
  })

  it('leaves the frame free for its own center (retry, resume, poster)', async () => {
    await render({ hasOwnCenter: true })
    expect(host.querySelector('[data-touch-surface]')).toBeNull()
    expect(host.querySelector('[data-touch-center]')).toBeNull()
    expect(host.querySelector('[aria-label="Exit fullscreen"]')).not.toBeNull()
  })
})
