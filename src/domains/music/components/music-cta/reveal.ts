/**
 * What a choice shows, and how a round goes back to asking.
 *
 * @module domains/music/components/music-cta/reveal
 * @remarks The song, its cover and the badges stay out of the accessibility
 * tree (templates and `hidden`) until the viewer has chosen.
 */
import { clientText } from '@shared/i18n/translate/client'

const copy = (round: HTMLElement, selector: string): Node | undefined =>
  round.querySelector<HTMLTemplateElement>(selector)?.content.cloneNode(true)

const choices = (round: HTMLElement) => [
  ...round.querySelectorAll<HTMLElement>('[data-quiz-choice]'),
]

/** @returns The sentence that says how the choice went */
export const reveal = (
  round: HTMLElement,
  cover: Element | null,
  chosen: HTMLElement
): string => {
  const { answer } = round.dataset
  const isRight = chosen.dataset.quizChoice === answer
  for (const choice of choices(round)) {
    const isAnswer = choice.dataset.quizChoice === answer
    let state = choice === chosen ? 'wrong' : 'other'
    if (isAnswer) state = 'correct'
    choice.dataset.state = state
    choice.setAttribute('aria-disabled', 'true')
    const badge = choice.querySelector<HTMLElement>(`[data-badge="${state}"]`)
    if (badge) badge.hidden = false
  }
  const song = copy(round, '[data-quiz-reveal]')
  const art = copy(round, '[data-quiz-art]')
  if (song) round.querySelector('[data-quiz-slot]')?.replaceChildren(song)
  if (art) cover?.replaceChildren(art)
  const told = round.querySelector<HTMLElement>('[data-sentence]')
  const sentence = told?.dataset.sentence ?? ''
  return `${isRight ? clientText('Correct.') : clientText('Not quite.')} ${sentence}`.trim()
}

export const clear = (round: HTMLElement, cover: Element | null): void => {
  for (const choice of choices(round)) {
    delete choice.dataset.state
    choice.removeAttribute('aria-disabled')
    for (const badge of choice.querySelectorAll<HTMLElement>('[data-badge]'))
      badge.hidden = true
  }
  round.querySelector('[data-quiz-slot]')?.replaceChildren()
  cover?.replaceChildren()
}
