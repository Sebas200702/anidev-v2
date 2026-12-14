// @vitest-environment happy-dom
/**
 * Unit tests for the delegated add-to-queue click handler.
 *
 * @module shared/__tests__/components/queue-add-script
 */
import {
  QUEUE_ADD_EVENT,
  takeHeldQueueAdd,
} from '@components/queue-add-button/events'
import { initQueueAdd } from '@components/queue-add-button/script'
import { afterEach, describe, expect, it, vi } from 'vitest'

let dispose = () => {}

afterEach(() => {
  dispose()
  document.body.innerHTML = ''
})

describe('initQueueAdd', () => {
  it('raises the window event and keeps the click off the card link', () => {
    document.body.innerHTML = `
      <a href="/anime/1" id="card">
        <span><button type="button" id="add" data-queue-add="anime"
          data-queue-mal-id="1" data-queue-title="Bebop"><i id="icon"></i></button></span>
      </a>`
    dispose = initQueueAdd()
    const onAdd = vi.fn()
    const onLink = vi.fn()
    window.addEventListener(QUEUE_ADD_EVENT, onAdd)
    document.getElementById('card')?.addEventListener('click', onLink)
    const click = new MouseEvent('click', { bubbles: true, cancelable: true })
    document.getElementById('icon')?.dispatchEvent(click)
    window.removeEventListener(QUEUE_ADD_EVENT, onAdd)
    expect(onAdd).toHaveBeenCalledOnce()
    expect((onAdd.mock.calls[0][0] as CustomEvent).detail).toEqual({
      kind: 'anime',
      malId: 1,
      title: 'Bebop',
    })
    expect(click.defaultPrevented).toBe(true)
    expect(onLink).not.toHaveBeenCalled()
  })

  it('ignores incomplete buttons and stops listening once disposed', () => {
    document.body.innerHTML = `
      <button id="bad" data-queue-add="anime">x</button>
      <button id="ok" data-queue-add="episode" data-queue-mal-id="1"
        data-queue-number="2" data-queue-anime-title="Bebop">y</button>`
    dispose = initQueueAdd()
    const onAdd = vi.fn()
    window.addEventListener(QUEUE_ADD_EVENT, onAdd)
    document.getElementById('bad')?.click()
    dispose()
    document.getElementById('ok')?.click()
    window.removeEventListener(QUEUE_ADD_EVENT, onAdd)
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('holds the request until the shell, still hydrating, takes it', () => {
    document.body.innerHTML = `<button id="b" data-queue-add="anime"
      data-queue-mal-id="1" data-queue-title="Bebop">x</button>`
    dispose = initQueueAdd()
    document.getElementById('b')?.click()
    expect(takeHeldQueueAdd()).toEqual({
      kind: 'anime',
      malId: 1,
      title: 'Bebop',
    })
    expect(takeHeldQueueAdd()).toBeUndefined()
  })

  it('holds nothing once a listener answers', () => {
    document.body.innerHTML = `<button id="b" data-queue-add="anime"
      data-queue-mal-id="1" data-queue-title="Bebop">x</button>`
    dispose = initQueueAdd()
    const answer = (event: Event) => event.preventDefault()
    window.addEventListener(QUEUE_ADD_EVENT, answer)
    document.getElementById('b')?.click()
    window.removeEventListener(QUEUE_ADD_EVENT, answer)
    expect(takeHeldQueueAdd()).toBeUndefined()
  })
})
