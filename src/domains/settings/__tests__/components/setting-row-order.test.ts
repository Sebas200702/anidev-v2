// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/components/setting-row-order
 */
import {
  drawOrder,
  moveItem,
  normalizeOrder,
  readOrder,
} from '@settings/components/setting-row/order'
import { expect, it } from 'vitest'

const KEYS = ['a', 'b', 'c']

it('keeps the stored order, drops what no longer exists and adds what is new', () => {
  expect(
    normalizeOrder(
      [
        { key: 'c', on: false },
        { key: 'gone', on: true },
        { key: 'c', on: true },
        { key: 'a', on: true },
      ],
      KEYS
    )
  ).toEqual([
    { key: 'c', on: false },
    { key: 'a', on: true },
    { key: 'b', on: true },
  ])
  expect(normalizeOrder(undefined, KEYS)).toEqual(
    KEYS.map((key) => ({ key, on: true }))
  )
})

it('moves an item one place and leaves the ends where they are', () => {
  const items = normalizeOrder(undefined, KEYS)
  expect(moveItem(items, 'b', -1).map(({ key }) => key)).toEqual([
    'b',
    'a',
    'c',
  ])
  expect(moveItem(items, 'a', -1)).toEqual(items)
  expect(moveItem(items, 'c', 1)).toEqual(items)
})

const render = () => {
  document.body.innerHTML = `<div data-setting="site.home.sections" data-kind="order"><ol>${KEYS.map(
    (key) =>
      `<li data-order-key="${key}"><input type="checkbox" /><button data-setting-move="-1"></button><button data-setting-move="1"></button></li>`
  ).join('')}</ol></div>`
  return document.querySelector<HTMLElement>('[data-setting]') as HTMLElement
}

it('draws the value and reads it back from the markup', () => {
  const row = render()
  const value = [
    { key: 'b', on: true },
    { key: 'a', on: false },
    { key: 'c', on: true },
  ]
  drawOrder(row, value)
  expect(readOrder(row)).toEqual(value)
  const buttons = row.querySelectorAll<HTMLButtonElement>('[data-setting-move]')
  expect(buttons[0]?.disabled).toBe(true)
  expect(buttons[1]?.disabled).toBe(false)
  expect(buttons[5]?.disabled).toBe(true)
})

it('keeps a fixed option last, whatever was saved', () => {
  const saved = [
    { key: 'c', on: false },
    { key: 'a', on: true },
  ]
  const items = normalizeOrder(saved, KEYS, ['c'])
  expect(items.at(-1)).toEqual({ key: 'c', on: false })
  expect(items[0]).toEqual({ key: 'a', on: true })
  expect(moveItem(items, 'c', -1, ['c'])).toEqual(items)
  const beforeFixed = items.at(-2)?.key ?? ''
  expect(moveItem(items, beforeFixed, 1, ['c'])).toEqual(items)
})
