// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/components/setting-row-script
 */
import { drawRow, storeRow } from '@settings/components/setting-row/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import { beforeEach, expect, it } from 'vitest'

const render = (attributes: string, inputs: string) => {
  document.body.innerHTML = `<div data-setting="x" ${attributes}>${inputs}<button data-setting-reset hidden></button></div>`
  return document.querySelector<HTMLElement>('[data-setting]') as HTMLElement
}

beforeEach(() => localStorage.clear())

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
