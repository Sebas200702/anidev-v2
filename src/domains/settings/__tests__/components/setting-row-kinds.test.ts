// @vitest-environment happy-dom
import {
  drawRow,
  getRowValue,
  resetRow,
  storeRow,
} from '@settings/components/setting-row/script'
import { readSetting, writeSetting } from '@settings/utils/settings-store'
import { beforeEach, describe, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

const render = (attributes: string, inputs: string) => {
  document.body.innerHTML = `<div ${attributes}>${inputs}<button data-setting-reset hidden></button></div>`
  return document.querySelector<HTMLElement>('[data-setting]') as HTMLElement
}
const input = (row: HTMLElement, index = 0) =>
  row.querySelectorAll<HTMLInputElement>('input')[index] as HTMLInputElement

beforeEach(() => installMemoryStorage())

describe('getRowValue', () => {
  it('prefers the stored value over the fallback', () => {
    const row = render('data-setting="site.motion" data-fallback="false"', '')
    expect(getRowValue(row)).toBe(false)
    writeSetting('site.motion', true)
    expect(getRowValue(row)).toBe(true)
  })

  it('completes a stored object with the fallback one', () => {
    const row = render(
      `data-setting="reader.reading" data-fallback='{"mode":"single","direction":"rtl"}'`,
      ''
    )
    writeSetting('reader.reading', { mode: 'double' })
    expect(getRowValue(row)).toEqual({ mode: 'double', direction: 'rtl' })
  })
})

describe('range rows', () => {
  const range = () =>
    render(
      'data-setting="player.crossfadeSeconds" data-kind="range" data-fallback="4" data-scale="10"',
      '<input type="range" min="0" max="100" /><output data-unit="s"></output>'
    )

  it('draws the scaled value, the filled track and the unit', () => {
    const row = range()
    writeSetting('player.crossfadeSeconds', 2.5)
    drawRow(row)
    expect(input(row).value).toBe('25')
    expect(input(row).style.getPropertyValue('--filled')).toBe('25%')
    expect(row.querySelector('output')?.textContent).toBe('25 s')
  })

  it('stores the value back at its own scale', () => {
    const row = range()
    input(row).value = '30'
    storeRow(row, input(row))
    expect(readSetting('player.crossfadeSeconds')).toBe(3)
  })

  it('shows the reset button only when it differs from the default', () => {
    const row = range()
    const reset = row.querySelector('[data-setting-reset]') as HTMLElement
    drawRow(row)
    expect(reset.hasAttribute('hidden')).toBe(true)
    writeSetting('player.crossfadeSeconds', 7)
    drawRow(row)
    expect(reset.hasAttribute('hidden')).toBe(false)
  })

  it('goes back to the default', () => {
    const row = range()
    writeSetting('player.crossfadeSeconds', 7)
    resetRow(row)
    expect(readSetting('player.crossfadeSeconds')).toBe(4)
  })
})

describe('list rows', () => {
  const list = () =>
    render(
      'data-setting="site.langs" data-kind="list" data-fallback="[]"',
      `<input type="checkbox" value='"en"' /><input type="checkbox" value='"es"' />`
    )

  it('checks the members of the stored list', () => {
    const row = list()
    writeSetting('site.langs', ['es'])
    drawRow(row)
    expect(input(row, 0).checked).toBe(false)
    expect(input(row, 1).checked).toBe(true)
  })

  it('shows nothing checked for a value that is not a list', () => {
    const row = list()
    writeSetting('site.langs', 'es')
    drawRow(row)
    expect(input(row, 1).checked).toBe(false)
  })

  it('stores every checked value', () => {
    const row = list()
    input(row, 0).checked = true
    input(row, 1).checked = true
    storeRow(row, input(row, 0))
    expect(readSetting('site.langs')).toEqual(['en', 'es'])
  })
})

describe('select rows', () => {
  it('stores the parsed value of the chosen option', () => {
    const row = render(
      'data-setting="site.sort" data-kind="select" data-fallback=\'"a"\'',
      `<select><option value='"a"'>A</option><option value='"b"'>B</option></select>`
    )
    const select = row.querySelector('select') as HTMLSelectElement
    select.selectedIndex = 1
    storeRow(row, select)
    expect(readSetting('site.sort')).toBe('b')
    drawRow(row)
    expect(select.selectedIndex).toBe(1)
  })
})

describe('switch rows', () => {
  it('draws on only for a true value and stores the checkbox', () => {
    const row = render(
      'data-setting="site.motion" data-kind="switch" data-fallback="false"',
      '<input type="checkbox" />'
    )
    writeSetting('site.motion', 'yes')
    drawRow(row)
    expect(input(row).checked).toBe(false)
    input(row).checked = true
    storeRow(row, input(row))
    expect(readSetting('site.motion')).toBe(true)
  })
})

describe('step buttons', () => {
  it('disable while the row is locked', () => {
    const row = render(
      'data-setting="player.crossfadeSeconds" data-kind="range" data-fallback="4" data-locked',
      '<input type="range" min="0" max="10" /><button data-setting-step="1"></button>'
    )
    drawRow(row)
    expect(
      (row.querySelector('[data-setting-step]') as HTMLButtonElement).disabled
    ).toBe(true)
  })

  it('stay enabled for a free row', () => {
    const row = render(
      'data-setting="player.crossfadeSeconds" data-kind="range" data-fallback="4"',
      '<input type="range" min="0" max="10" /><button data-setting-step="1"></button>'
    )
    drawRow(row)
    expect(
      (row.querySelector('[data-setting-step]') as HTMLButtonElement).disabled
    ).toBe(false)
  })
})

describe('order rows', () => {
  it('draws the stored order with its on and off state', () => {
    const row = render(
      'data-setting="site.order" data-kind="order" data-fallback="[]"',
      `<ul><li data-order-key="a"><input type="checkbox" /></li><li data-order-key="b"><input type="checkbox" /></li></ul>`
    )
    writeSetting('site.order', [
      { key: 'b', on: false },
      { key: 'a', on: true },
    ])
    drawRow(row)
    const keys = [...row.querySelectorAll<HTMLElement>('[data-order-key]')].map(
      (item) => item.dataset.orderKey
    )
    expect(keys).toEqual(['b', 'a'])
    expect(input(row, 0).checked).toBe(false)
    storeRow(row, input(row, 0))
    expect(readSetting('site.order')).toEqual([
      { key: 'b', on: false },
      { key: 'a', on: true },
    ])
  })
})
