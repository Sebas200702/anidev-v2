/**
 * The X of a card: reads the title on screen and asks before removing it.
 *
 * @module domains/search/components/continue-shelf/removal
 */
import { clientText } from '@shared/i18n/translate/client'
import { confirmAction } from '@components/confirm'
import { removeTitle } from './remove-title'
import type { RemovalContext, RemovalTarget } from './types'

const targetOf = (card: HTMLElement): RemovalTarget | null => {
  const { continueCard: kind, continueUpdated } = card.dataset
  const id = Number(card.dataset.continueId)
  if ((kind !== 'anime' && kind !== 'manga') || !id) return null
  const image = card.querySelector<HTMLImageElement>('[data-continue-image]')
  return {
    kind,
    id,
    title: card.querySelector('[data-continue-title]')?.textContent ?? '',
    image: image?.getAttribute('src') ?? undefined,
    updatedAt: continueUpdated ?? '',
  }
}

/** The X of a card: asks, then removes. */
export const askRemoval = async (
  button: HTMLElement,
  context: RemovalContext
): Promise<void> => {
  const card = button.closest<HTMLElement>('[data-continue-card]')
  const target = card ? targetOf(card) : null
  if (!target) return
  const answer = await confirmAction({
    anchor: button,
    title: clientText('Remove {title} from the list?', { title: target.title }),
    body: clientText(
      'Your place is kept. The title comes back when you watch more of it.'
    ),
    cancelLabel: clientText('Keep it'),
    confirmLabel: clientText('Remove'),
    tone: 'default',
  })
  if (answer === 'confirm') removeTitle(target, context)
}
