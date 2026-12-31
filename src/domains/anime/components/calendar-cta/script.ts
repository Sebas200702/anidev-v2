/**
 * Picking the week and saving it.
 *
 * @module domains/anime/components/calendar-cta/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { viewerZone } from '@anime/components/calendar-zone/zone'
import { asButton } from '@components/closing-cta/as-button'
import { toast } from '@components/toaster'
import { removeWeek, saveWeek } from './save'
import { drawSlots, writeTimes } from './slots'
import { describeZone } from './week'

const shows = (count: number) =>
  clientText(count === 1 ? '{count} show' : '{count} shows', { count })
const nightCount = (count: number) =>
  clientText(count === 1 ? '{count} night' : '{count} nights', { count })

const savedKey = (kept: number) =>
  kept
    ? 'Saved {shows} to your list, {count} already there'
    : 'Saved {shows} to your list'

const report = ({
  added,
  kept,
  failed,
}: Awaited<ReturnType<typeof saveWeek>>) => {
  const saved = { shows: shows(added.length), count: kept }
  toast({
    id: 'week',
    kind: failed ? 'error' : 'success',
    title: failed
      ? clientText('Could not save {shows}. Try again.', {
          shows: shows(failed),
        })
      : clientText(savedKey(kept), saved),
    ...(added.length > 0 && {
      action: {
        label: clientText('Undo'),
        run: async () => {
          if (await removeWeek(added))
            toast({
              id: 'week',
              kind: 'error',
              title: clientText('Could not undo that'),
            })
        },
      },
    }),
  })
}

export const initWeekBuilder = (root: HTMLElement): void => {
  const zone = viewerZone()
  const $ = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-week-${name}]`)
  const picks = [...root.querySelectorAll<HTMLElement>('[data-week-pick]')]
  const save = $<HTMLButtonElement>('save')
  const reset = $<HTMLButtonElement>('reset')
  const line = $('line')
  const chosen = () =>
    picks.filter((pick) => pick.getAttribute('aria-pressed') === 'true')

  const draw = () => {
    const picked = chosen()
    const nights = drawSlots(root, picked, zone)
    const text = picked.length
      ? `${shows(picked.length)}, ${nightCount(nights)}.`
      : clientText('Tap a cover. It drops on its day.')
    if (line) line.textContent = text
    for (const button of [save, reset])
      if (button) button.disabled = picked.length === 0
    return text
  }
  const say = (text: string) => {
    const status = $('status')
    if (status) status.textContent = text
  }

  for (const pick of picks) {
    asButton(pick)
    pick.setAttribute('aria-pressed', 'false')
    pick.addEventListener('click', (event) => {
      event.preventDefault()
      const isOn = pick.getAttribute('aria-pressed') !== 'true'
      pick.setAttribute('aria-pressed', String(isOn))
      say(draw())
    })
  }
  reset?.addEventListener('click', () => {
    for (const pick of picks) pick.setAttribute('aria-pressed', 'false')
    say(draw())
    picks[0]?.focus()
  })
  save?.addEventListener('click', async () => {
    const ids = chosen().map((pick) => Number(pick.dataset.weekPick))
    save.disabled = true
    report(await saveWeek(ids))
    save.disabled = chosen().length === 0
  })

  writeTimes(root, zone)
  const zoneName = $('zone')
  if (zoneName) zoneName.textContent = describeZone(zone, Date.now())
  for (const button of [save, reset]) if (button) button.hidden = false
  const season = $('season')
  if (season) season.hidden = true
  draw()
}
