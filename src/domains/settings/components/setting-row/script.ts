/**
 * Fills the rows with what is stored and stores what is chosen.
 *
 * @module domains/settings/components/setting-row/script
 */
import {
  isRecord,
  isSameSetting,
  readSetting,
  writeSetting,
} from '@settings/utils/settings-store'
import { writeAudioRow } from './audio-rows'
import { drawOrder, readOrder } from './order'

const parse = (text: string | undefined): unknown => JSON.parse(text ?? 'null')

/** What the row stands for now: the stored value over the one that applies. */
export const getRowValue = (row: HTMLElement): unknown => {
  const fallback = parse(row.dataset.fallback)
  const stored = readSetting(row.dataset.setting ?? '')
  if (isRecord(fallback) && isRecord(stored)) return { ...fallback, ...stored }
  return stored ?? fallback
}

const getInputs = (row: HTMLElement) =>
  row.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')

const drawRange = (row: HTMLElement, input: HTMLInputElement) => {
  const { min, max, valueAsNumber } = input
  const filled =
    ((valueAsNumber - Number(min)) / (Number(max) - Number(min))) * 100
  input.style.setProperty('--filled', `${filled}%`)
  const output = row.querySelector('output')
  if (output) output.textContent = `${valueAsNumber} ${output.dataset.unit}`
}

const drawInput = (
  row: HTMLElement,
  input: HTMLInputElement | HTMLSelectElement,
  value: unknown
) => {
  if (input instanceof HTMLSelectElement) {
    const options = [...input.options]
    const find = (wanted: unknown) =>
      options.findIndex((option) => isSameSetting(parse(option.value), wanted))
    // A value stored before the options changed shows the default instead.
    const index = find(value)
    input.selectedIndex =
      index === -1 ? find(parse(row.dataset.fallback)) : index
  } else if (input.type === 'range') {
    input.value = String(
      Math.round(Number(value) * Number(row.dataset.scale ?? 1))
    )
    drawRange(row, input)
  } else if (row.dataset.kind === 'switch') input.checked = value === true
  else if (row.dataset.kind === 'list') {
    input.checked = Array.isArray(value) && value.includes(parse(input.value))
  } else input.checked = isSameSetting(parse(input.value), value)
}

/** Shows the stored value of a row and whether it can be used. */
export const drawRow = (row: HTMLElement) => {
  const value = getRowValue(row)
  const needs = parse(row.dataset.needs)
  const isOff =
    isRecord(needs) &&
    isSameSetting(
      needs.off,
      readSetting(String(needs.path)) ?? findFallback(String(needs.path))
    )
  const isLocked = row.dataset.locked !== undefined
  row.toggleAttribute('data-off', isOff)
  if (row.dataset.kind === 'order') drawOrder(row, value)
  for (const input of getInputs(row)) {
    if (row.dataset.kind !== 'order') drawInput(row, input, value)
    input.disabled =
      isOff || isLocked || input.dataset.lockedOption !== undefined
  }
  for (const button of row.querySelectorAll<HTMLButtonElement>(
    '[data-setting-step]'
  )) {
    button.disabled = isOff || isLocked
  }
  row
    .querySelector('[data-setting-reset]')
    ?.toggleAttribute(
      'hidden',
      isSameSetting(parse(row.dataset.fallback), value)
    )
}

const findFallback = (path: string): unknown =>
  parse(
    document.querySelector<HTMLElement>(`[data-setting="${path}"]`)?.dataset
      .fallback
  )

/** What the controls of a row say. */
const readInputs = (
  row: HTMLElement,
  input: HTMLInputElement | HTMLSelectElement
) => {
  if (row.dataset.kind === 'switch') return (input as HTMLInputElement).checked
  if (row.dataset.kind === 'order') return readOrder(row)
  if (row.dataset.kind === 'range') {
    return Number(input.value) / Number(row.dataset.scale ?? 1)
  }
  if (row.dataset.kind === 'list') {
    return [...getInputs(row)]
      .filter((item) => (item as HTMLInputElement).checked)
      .map((item) => parse(item.value))
  }
  return parse(input.value)
}

/** Stores what was just chosen in a row. */
export const storeRow = (
  row: HTMLElement,
  input: HTMLInputElement | HTMLSelectElement
) => {
  const chosen = readInputs(row, input)
  if (writeAudioRow(row.dataset.setting ?? '', chosen)) return
  const current = getRowValue(row)
  writeSetting(
    row.dataset.setting ?? '',
    // An object option only says part of the value; the rest stays.
    isRecord(chosen) && isRecord(current) ? { ...current, ...chosen } : chosen
  )
}

/** Forgets the choice of a row. */
export const resetRow = (row: HTMLElement) => {
  const fallback = parse(row.dataset.fallback)
  if (writeAudioRow(row.dataset.setting ?? '', fallback)) return
  writeSetting(row.dataset.setting ?? '', fallback)
}
