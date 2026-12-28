/**
 * The quiz: one round at a time, starting anywhere (the page is edge cached).
 *
 * @module domains/music/components/music-cta/script
 */
import { asButton } from '@components/closing-cta/as-button'
import { initClip } from './clip'
import { clear, reveal } from './reveal'

export const initMusicQuiz = (
  root: HTMLElement,
  random: () => number = Math.random
): void => {
  const rounds = [...root.querySelectorAll<HTMLElement>('[data-quiz-round]')]
  const status = root.querySelector('[data-quiz-status]')
  const cover = root.querySelector('[data-quiz-cover]')
  let at = Math.floor(random() * rounds.length)
  const current = () => rounds[at] as HTMLElement
  if (rounds.length === 0) return
  const show = () => {
    for (const [index, round] of rounds.entries()) round.hidden = index !== at
  }
  show()
  const stop = initClip(root, current)
  for (const link of root.querySelectorAll<HTMLElement>('[data-quiz-choice]'))
    asButton(link)

  const next = () => {
    stop()
    clear(current(), cover)
    at = (at + 1) % rounds.length
    show()
    if (status) status.textContent = ''
    root.querySelector<HTMLElement>('[data-quiz-play]')?.focus()
  }

  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    if (event.target.closest('[data-quiz-next]')) return next()
    const choice = event.target.closest<HTMLElement>('[data-quiz-choice]')
    if (!choice) return
    event.preventDefault()
    if (choice.dataset.state) return
    const said = reveal(current(), cover, choice)
    if (status) status.textContent = said
  })
}
