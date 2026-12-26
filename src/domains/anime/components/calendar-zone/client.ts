/**
 * Fills the time-zone line and runs its picker.
 *
 * @module domains/anime/components/calendar-zone/client
 */
import { zoneLabel } from '@anime/utils/calendar-time'
import { openModal } from '@components/modal'
import { saveZone, viewerZone } from './zone'

export const ZONE_CHANGE_EVENT = 'calendar:zone'

const fill = (root: HTMLElement) => {
  const { city, offset, japan } = zoneLabel(viewerZone(), Date.now())
  const name = root.querySelector('[data-zone-name]')
  const rest = root.querySelector('[data-zone-japan]')
  if (name) name.textContent = `${city}, ${offset}`
  if (rest) rest.textContent = japan
}

/** @returns Nothing; a page without the line is left alone */
export const initCalendarZone = (): void => {
  const root = document.querySelector<HTMLElement>('[data-calendar-zone]')
  const select = document.querySelector<HTMLSelectElement>('[data-zone-select]')
  const button = root?.querySelector<HTMLButtonElement>('[data-zone-change]')
  const dialog = select?.closest('dialog')
  if (!root || !select || !button || !dialog) return
  fill(root)
  button.hidden = false
  button.addEventListener('click', () => {
    if (select.options.length <= 1) {
      for (const zone of Intl.supportedValuesOf('timeZone')) {
        select.add(new Option(zone.replaceAll('_', ' '), zone))
      }
    }
    select.value = viewerZone()
    openModal(dialog)
  })
  select.addEventListener('change', () => {
    saveZone(select.value)
    fill(root)
    document.dispatchEvent(new CustomEvent(ZONE_CHANGE_EVENT))
  })
}
