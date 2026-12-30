/**
 * The quiz: one round at a time. The page is edge cached and carries the same
 * rounds for everybody, so drawn ones are asked for and take their place.
 *
 * @module domains/music/components/music-cta/script
 */
import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'
import { asButton } from '@components/closing-cta/as-button'
import { initClip } from './clip'
import { clear, reveal } from './reveal'

const PARTIAL = '/partials/pick/music'

/** Markup of drawn rounds, or `undefined` when none arrives. */
const drawRounds = async (exclude: string): Promise<string | undefined> => {
  try {
    const response = await fetch(
      localizeHref(`${PARTIAL}?exclude=${exclude}`, pageLocale())
    )
    const html = response.ok ? await response.text() : ''
    return html.includes('data-quiz-round') ? html : undefined
  } catch {
    return undefined
  }
}

export const initMusicQuiz = (
  root: HTMLElement,
  random: () => number = Math.random
): void => {
  const find = () => [
    ...root.querySelectorAll<HTMLElement>('[data-quiz-round]'),
  ]
  let rounds = find()
  const status = root.querySelector('[data-quiz-status]')
  const cover = root.querySelector('[data-quiz-cover]')
  let at = Math.floor(random() * rounds.length)
  const current = () => rounds[at] as HTMLElement
  if (rounds.length === 0) return
  let seen = 1
  let queued: string | undefined
  let isDrawing = false
  let isTouched = false
  const show = () => {
    for (const [index, round] of rounds.entries()) round.hidden = index !== at
  }
  const wire = () => {
    for (const link of root.querySelectorAll<HTMLElement>('[data-quiz-choice]'))
      asButton(link)
  }
  show()
  const stop = initClip(root, current)
  wire()

  /** Puts the queued rounds in place of the ones on screen. */
  const swap = (): boolean => {
    const list = root.querySelector('[data-quiz-rounds]')
    if (!queued || !list) return false
    list.innerHTML = queued
    queued = undefined
    rounds = find()
    at = 0
    seen = 1
    show()
    wire()
    return true
  }
  const draw = async () => {
    if (isDrawing || queued) return
    isDrawing = true
    queued = await drawRounds(rounds.map((r) => r.dataset.musicId).join(','))
    isDrawing = false
    // Nobody has played yet: the drawn rounds can show at once.
    if (!isTouched) swap()
  }

  const next = () => {
    stop()
    clear(current(), cover)
    // After the last round come the drawn ones; without them, the first again.
    if (seen < rounds.length || !swap()) {
      at = (at + 1) % rounds.length
      seen += 1
      show()
    }
    if (seen >= rounds.length) void draw()
    if (status) status.textContent = ''
    root.querySelector<HTMLElement>('[data-quiz-play]')?.focus()
  }

  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    isTouched = true
    if (event.target.closest('[data-quiz-next]')) return next()
    const choice = event.target.closest<HTMLElement>('[data-quiz-choice]')
    if (!choice) return
    event.preventDefault()
    if (choice.dataset.state) return
    const said = reveal(current(), cover, choice)
    if (status) status.textContent = said
  })
  void draw()
}
