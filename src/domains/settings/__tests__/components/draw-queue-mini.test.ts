// @vitest-environment happy-dom
/**
 * The queue and mini player previews follow the settings of their pages.
 *
 * @module domains/settings/__tests__/components/draw-queue-mini
 */
import { drawMini } from '@settings/components/settings-preview/draw-mini'
import { drawQueue } from '@settings/components/settings-preview/draw-queue'
import type { Find } from '@settings/components/settings-preview/helpers'
import { writeSetting } from '@settings/utils/settings-store'
import { beforeEach, describe, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

const find: Find = <T extends Element = HTMLElement>(name: string) =>
  document.querySelector<T>(`[data-preview-${name}]`)

beforeEach(() => installMemoryStorage())

describe('drawQueue', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div><p data-preview-queue-note></p><ul>
      <li data-preview-kind="anime"></li><li data-preview-kind="music"></li>
      <li data-preview-kind="manga"></li><li data-preview-queue-end></li></ul></div>`
  })
  const kinds = () =>
    [...document.querySelectorAll<HTMLElement>('[data-preview-kind]')].map(
      (item) => item.hidden
    )

  it('shows everything in one line by default', () => {
    drawQueue(find)
    expect(kinds()).toEqual([false, false, false])
    expect(find('queue-note')?.textContent).toBe(
      'Episodes, songs and chapters in one line'
    )
    expect(find('queue-end')?.textContent).toBe('Then something similar')
  })

  it('keeps only episodes when each kind has its own queue', () => {
    writeSetting('player.queue.isCombined', false)
    drawQueue(find)
    expect(kinds()).toEqual([false, true, true])
    expect(find('queue-note')?.textContent).toBe(
      'Only episodes. Songs and chapters wait in their own queue'
    )
  })

  it.each([
    ['stop', 'Then it stops'],
    ['restart', 'Then it starts again'],
    ['next', 'Then the next season'],
    ['similar', 'Then something similar'],
    ['exit', 'Then it closes the player'],
  ])('says what happens at the end: %s', (onEnd, text) => {
    writeSetting('player.queue.onEnd', onEnd)
    drawQueue(find)
    expect(find('queue-end')?.textContent).toBe(text)
  })
})

describe('drawMini', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div data-preview-mini></div><p data-preview-mini-note hidden></p>'
  })
  const mini = () => find('mini') as HTMLElement

  it('shows the card, with no note, while it is on', () => {
    drawMini(find)
    expect(mini().hidden).toBe(false)
    expect(find('mini-note')?.hidden).toBe(true)
  })

  it.each([
    ['sound', 'You leave, the sound goes on'],
    ['stop', 'You leave, it stops'],
  ])('says what leaving does without the card: %s', (onLeave, text) => {
    writeSetting('player.mini.isEnabled', false)
    writeSetting('player.mini.onLeave', onLeave)
    drawMini(find)
    expect(mini().hidden).toBe(true)
    expect(find('mini-note')?.hidden).toBe(false)
    expect(find('mini-note')?.textContent).toBe(text)
  })

  it('moves to the place chosen and drops the old one', () => {
    writeSetting('player.mini.place', 'top-left')
    drawMini(find)
    expect(mini().style.top).toBe('1rem')
    expect(mini().style.left).toBe('1rem')
    writeSetting('player.mini.place', 'bottom-right')
    drawMini(find)
    expect(mini().style.top).toBe('')
    expect(mini().style.left).toBe('')
    expect(mini().style.right).toBe('1rem')
    expect(mini().style.bottom).toBe('1rem')
  })

  it('scales the width with the size', () => {
    writeSetting('player.mini.width', 260)
    drawMini(find)
    expect(mini().style.width).toBe('20%')
  })
})
