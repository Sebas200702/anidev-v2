/**
 * The one thing offered over the video, from the overlay model of the site.
 *
 * @module domains/tv/components/TvPlayer/prompt
 * @remarks
 * A remote reaches one place at a time, so only the most urgent offer shows:
 * the next episode, where to resume, skipping a part, starting over.
 */
import type { OverlayModel } from '@player/components/EpisodeOverlay/use-overlay-model'
import { clientText } from '@shared/i18n/translate/client'

export interface PromptButton {
  label: string
  onPress: () => void
}

export interface TvPrompt {
  /** Changes when a different offer takes the place. */
  id: string
  kind: 'ticket' | 'card'
  /** Line over the title of a card. */
  kicker?: string
  title?: string
  imageUrl?: string
  /** Share (0-1) of the countdown left. */
  remaining?: number
  buttons: PromptButton[]
  /** Back on a card. */
  onDismiss?: () => void
}

type View = OverlayModel['view']

const getNext = (card: NonNullable<View['nextCard']>): TvPrompt => {
  const { isAuto = true, isAsking = false, seconds, number } = card
  const kicker = isAsking ? clientText('Still there?') : clientText('Next')
  const counting = isAuto
    ? clientText('Play now · {seconds} s', { seconds })
    : clientText('Play next')
  return {
    id: 'next',
    kind: 'card',
    kicker: number
      ? `${kicker} · ${clientText('Ep. {number}', { number })}`
      : kicker,
    title: card.title,
    imageUrl: card.imageUrl,
    remaining: isAuto ? card.remaining : undefined,
    buttons: [
      {
        label: isAsking ? clientText('Keep watching') : counting,
        onPress: card.onPlay,
      },
      { label: clientText('Cancel'), onPress: card.onCancel },
    ],
    onDismiss: card.onCancel,
  }
}

const getResume = (card: NonNullable<View['resumeCard']>): TvPrompt => ({
  id: 'resume',
  kind: 'card',
  kicker: clientText('Resume at {time}?', { time: card.savedLabel }),
  title: card.title,
  imageUrl: card.imageUrl,
  remaining: card.remaining,
  buttons: [
    { label: clientText('Keep watching'), onPress: card.onContinue },
    { label: clientText('Start over'), onPress: card.onRestart },
  ],
  onDismiss: card.onContinue,
})

/** The most urgent offer, `undefined` while there is none. */
export const getPrompt = (view: View): TvPrompt | undefined => {
  if (view.nextCard) return getNext(view.nextCard)
  if (view.resumeCard) return getResume(view.resumeCard)
  if (view.skip) {
    const { segment, onSkip } = view.skip
    return {
      id: `skip:${segment}`,
      kind: 'ticket',
      buttons: [{ label: `${clientText('Skip')} ${segment}`, onPress: onSkip }],
    }
  }
  return view.restart
    ? {
        id: 'restart',
        kind: 'ticket',
        buttons: [
          { label: clientText('Start over'), onPress: view.restart.onRestart },
        ],
      }
    : undefined
}
