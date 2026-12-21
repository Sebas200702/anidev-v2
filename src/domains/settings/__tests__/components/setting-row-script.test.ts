// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/components/setting-row-script
 */
import { drawRow, storeRow } from '@settings/components/setting-row/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import { beforeEach, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

const render = (attributes: string, inputs: string) => {
  document.body.innerHTML = `<div data-setting="x" ${attributes}>${inputs}<button data-setting-reset hidden></button></div>`
  return document.querySelector<HTMLElement>('[data-setting]') as HTMLElement
}

beforeEach(() => installMemoryStorage())

it('keeps the other half of an object value', () => {
  const row = render(
    `data-setting="reader.reading" data-kind="segments" data-fallback='{"mode":"single","direction":"rtl"}'`,
    `<input type="radio" name="a" value='{"mode":"double"}' />`
  )
  row.setAttribute('data-setting', 'reader.reading')
  const input = row.querySelector('input') as HTMLInputElement
  input.checked = true
  storeRow(row, input)
  expect(readSetting('reader.reading')).toEqual({
    mode: 'double',
    direction: 'rtl',
  })
})

it('disables a row while the one it needs is off', () => {
  const row = render(
    `data-kind="switch" data-fallback="false" data-needs='{"path":"reader.visual.nightFilter","off":false}'`,
    '<input type="checkbox" />'
  )
  row.setAttribute('data-setting', 'reader.visual.other')
  writeSetting('reader.visual.nightFilter', false)
  drawRow(row)
  expect(row.querySelector('input')?.disabled).toBe(true)
  writeSetting('reader.visual.nightFilter', true)
  drawRow(row)
  expect(row.querySelector('input')?.disabled).toBe(false)
})

it('keeps a row locked for a visitor even when nothing else disables it', () => {
  const row = render(
    `data-setting="site.lists.defaultStatus" data-kind="switch" data-fallback="false" data-locked`,
    '<input type="checkbox" />'
  )
  drawRow(row)
  expect(row.querySelector('input')?.disabled).toBe(true)
})

it('shows the fallback when the stored value is not an option any more', () => {
  const row = render(
    `data-setting="site.lists.defaultStatus" data-kind="select" data-fallback='"plan_to_watch"'`,
    `<select><option value='"plan_to_watch"'>Plan</option><option value='"watching"'>Watching</option></select>`
  )
  writeSetting('site.lists.defaultStatus', 'dropped')
  drawRow(row)
  expect(row.querySelector('select')?.value).toBe('"plan_to_watch"')
})

it('keeps an option that needs an account locked for a visitor', () => {
  const row = render(
    `data-kind="segments" data-fallback='"a"'`,
    `<input type="radio" name="k" value='"a"' /><input type="radio" name="k" value='"b"' data-locked-option />`
  )
  drawRow(row)
  const [free, locked] = row.querySelectorAll('input')
  expect(free?.disabled).toBe(false)
  expect(locked?.disabled).toBe(true)
})
