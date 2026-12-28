/**
 * Logic of the `order` control: a list to move up and down and to switch off.
 *
 * @module domains/settings/components/setting-row/order
 * @remarks
 * The value is an array of `{ key, on }`. The markup lists every option once
 * (`[data-order-key]`); the stored value only says in which order and which
 * are on, so an option added later shows up, on, at the end. A fixed option
 * (`data-order-fixed`) is always last and only switches off.
 */
import { isRecord, writeSetting } from '@settings/utils/settings-store'

export interface OrderItem {
  key: string
  on: boolean
}

/**
 * The stored entries that still exist, then the options the value lacks, on;
 * the fixed ones last.
 */
export const normalizeOrder = (
  value: unknown,
  keys: readonly string[],
  fixed: readonly string[] = []
): OrderItem[] => {
  const known = new Set(keys)
  const seen = new Set<string>()
  const items: OrderItem[] = []
  for (const entry of Array.isArray(value) ? value : []) {
    if (!isRecord(entry) || typeof entry.key !== 'string') continue
    if (!known.has(entry.key) || seen.has(entry.key)) continue
    seen.add(entry.key)
    items.push({ key: entry.key, on: entry.on !== false })
  }
  for (const key of keys) if (!seen.has(key)) items.push({ key, on: true })
  const isFixed = (item: OrderItem) => fixed.includes(item.key)
  return [...items.filter((item) => !isFixed(item)), ...items.filter(isFixed)]
}

/** The same items with `key` moved `delta` places; the ends stay put. */
export const moveItem = (
  items: readonly OrderItem[],
  key: string,
  delta: number,
  fixed: readonly string[] = []
): OrderItem[] => {
  const from = items.findIndex((item) => item.key === key)
  const to = from + delta
  if (from < 0 || to < 0 || to >= items.length) return [...items]
  if (fixed.includes(key) || fixed.includes(items[to]?.key ?? ''))
    return [...items]
  const next = [...items]
  const [moved] = next.splice(from, 1)
  if (moved) next.splice(to, 0, moved)
  return next
}

const getItems = (row: HTMLElement) => [
  ...row.querySelectorAll<HTMLElement>('[data-order-key]'),
]

const getFixed = (row: HTMLElement) =>
  getItems(row)
    .filter((item) => item.dataset.orderFixed !== undefined)
    .map((item) => item.dataset.orderKey ?? '')

/** Puts the items of a row in the order of `value` and shows what is on. */
export const drawOrder = (row: HTMLElement, value: unknown) => {
  const elements = getItems(row)
  const byKey = new Map(elements.map((item) => [item.dataset.orderKey, item]))
  const fixed = getFixed(row)
  const items = normalizeOrder(
    value,
    elements.map((item) => item.dataset.orderKey ?? ''),
    fixed
  )
  const movable = items.length - fixed.length
  const list = elements[0]?.parentElement
  items.forEach(({ key, on }, index) => {
    const element = byKey.get(key)
    if (!element) return
    list?.append(element)
    const checkbox = element.querySelector<HTMLInputElement>('input')
    if (checkbox) checkbox.checked = on
    for (const button of element.querySelectorAll<HTMLButtonElement>(
      '[data-setting-move]'
    )) {
      const delta = Number(button.dataset.settingMove)
      button.disabled =
        (delta < 0 && index === 0) || (delta > 0 && index === movable - 1)
    }
  })
}

/** What the items of a row say, top to bottom. */
export const readOrder = (row: HTMLElement): OrderItem[] =>
  getItems(row).map((item) => ({
    key: item.dataset.orderKey ?? '',
    on: item.querySelector<HTMLInputElement>('input')?.checked !== false,
  }))

/** Stores the row with `key` moved `delta` places. */
export const moveOrder = (row: HTMLElement, key: string, delta: number) => {
  writeSetting(
    row.dataset.setting ?? '',
    moveItem(readOrder(row), key, delta, getFixed(row))
  )
}
