/**
 * Draws the picked shows on their days, in the viewer's zone.
 *
 * @module domains/anime/components/calendar-cta/slots
 */
import { clientText } from '@shared/i18n/translate/client'
import { DAY_LABELS, describeSlot } from './week'

const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export const writeTimes = (root: HTMLElement, zone: string): void => {
  for (const pick of root.querySelectorAll<HTMLElement>('[data-week-pick]')) {
    const { day, time } = describeSlot(Number(pick.dataset.at), zone)
    const line = pick.querySelector('[data-pick-time]')
    if (line) line.textContent = `${clientText(DAY_LABELS[day])} ${time}`
  }
}

const art = (source: string) => {
  const image = document.createElement('img')
  image.src = source
  image.alt = ''
  image.className =
    'absolute -inset-0.5 size-[calc(100%+4px)] max-w-none object-cover'
  return image
}

/** @returns The days that hold something */
export const drawSlots = (
  root: HTMLElement,
  picked: readonly HTMLElement[],
  zone: string
): number => {
  const sorted = [...picked].sort(
    (a, b) => Number(a.dataset.at) - Number(b.dataset.at)
  )
  let nights = 0
  for (const slot of root.querySelectorAll<HTMLElement>('[data-week-day]')) {
    const day = Number(slot.dataset.weekDay)
    const here = sorted.flatMap((pick) => {
      const at = describeSlot(Number(pick.dataset.at), zone)
      return at.day === day ? [{ pick, time: at.time }] : []
    })
    const [first] = here
    slot.toggleAttribute('data-filled', !!first)
    if (first) nights++
    const frame = slot.querySelector('[data-day-art]')
    frame?.replaceChildren(
      ...(first ? [art(first.pick.dataset.image ?? '')] : [])
    )
    const more = here.length > 1 ? ` +${here.length - 1}` : ''
    const time = slot.querySelector('[data-day-time]')
    if (time)
      time.textContent = first ? `${first.time}${more}` : clientText('Free')
    const titles = here.map(({ pick }) => pick.dataset.title).join(', ')
    const summary = first ? `${titles} ${first.time}` : clientText('free')
    slot.setAttribute('aria-label', `${clientText(DAY_NAMES[day])}: ${summary}`)
  }
  return nights
}
