/**
 * Client controller of `OnboardingFavorites`.
 *
 * @module domains/user/components/onboarding-favorites/script
 */
import { clientText } from '@shared/i18n/translate/client'
import { setFormAlert } from '@components/form-alert/script'
import {
  bindOnboardingForm,
  findOnboardingForm,
  setStepEmpty,
} from '@user/components/onboarding-step/script'
import { MAX_FAVORITES_PER_LIST } from '@user/constants'
import type { FavoriteType } from '@user/mappers/favorite-item'
import { createDraft } from '@utils/form-draft'
import { bindBrowser } from './browser'
import { readCard } from './cards'
import { groupKeys } from './helpers'
import { drawPicked } from './tray'
import type { PickedItem } from './types'

const readStored = (root: HTMLElement): PickedItem[] =>
  JSON.parse(root.dataset.favorites || '[]')

/**
 * Wires the favourites step on the page.
 *
 * @returns A disposer, or `undefined` when the page has no such step
 */
export const initOnboardingFavorites = (): (() => void) | undefined => {
  const form = findOnboardingForm()
  const stored = form?.querySelector<HTMLElement>('[data-favorites]')
  if (!form || !stored) return
  const controller = new AbortController()
  const { signal } = controller
  const draft = createDraft<PickedItem[]>(form.dataset.userId)
  const kept = draft.read()
  const picked = new Map(
    (kept ?? readStored(stored)).map((item) => [item.key, item])
  )

  const draw = () => {
    drawPicked(form, picked)
    setStepEmpty(form, picked.size === 0)
  }

  const toggle = (item: PickedItem) => {
    const type = item.key.split(':')[0] as FavoriteType
    const isFull =
      groupKeys(picked.keys())[type].length >= MAX_FAVORITES_PER_LIST
    if (!picked.delete(item.key)) {
      if (isFull)
        return setFormAlert(
          form,
          clientText('You can pick up to {count} of each. Remove one first.', {
            count: MAX_FAVORITES_PER_LIST,
          })
        )
      picked.set(item.key, item)
    }
    setFormAlert(form, '')
    draft.write([...picked.values()])
    draw()
  }

  const onClick = (event: Event) => {
    const target = event.target as Element
    const card = target.closest<HTMLElement>('[data-favorite]')
    if (card) return toggle(readCard(card))
    if (!target.closest('[data-tray-remove]')) return
    const slot = target.closest<HTMLElement>('[data-tray-slot]')
    const item = picked.get(slot?.dataset.traySlot ?? '')
    if (item) toggle(item)
  }

  const readAnswers = () => {
    const { anime, manga, music } = groupKeys(picked.keys())
    return {
      favoriteAnimes: anime,
      favoriteMangas: manga,
      favoriteMusic: music,
    }
  }

  form.addEventListener('click', onClick, { signal })
  bindBrowser(form, draw, signal)
  bindOnboardingForm(form, readAnswers, signal, draft)
  if (kept) draw()
  return () => controller.abort()
}
