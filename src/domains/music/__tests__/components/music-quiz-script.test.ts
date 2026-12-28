// @vitest-environment happy-dom
/**
 * The quiz: play, choose, reveal, next, and silence on leaving.
 *
 * @module domains/music/__tests__/components/music-quiz-script
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  state: { musicId: undefined as number | undefined, status: 'idle' },
}))
vi.mock('@player/services/preview', () => ({
  previewSlot: { start: m.start, stop: m.stop },
  previewStore: { getState: () => m.state, subscribe: () => () => {} },
}))

import { initMusicQuiz } from '@music/components/music-cta/script'

const round = (id: number, answer: number) => `
  <div data-quiz-round data-music-id="${id}" data-audio="/media/music/${id}/audio" data-answer="${answer}" hidden>
    <a data-quiz-choice="1" href="/anime/1">One</a>
    <a data-quiz-choice="2" href="/anime/2">Two</a>
    <div data-quiz-slot></div>
    <template data-quiz-reveal><p data-quiz-song>Song ${id}</p><button data-quiz-next>Next one</button></template>
    <template data-quiz-art><img alt="" src="/cover"></template>
  </div>`

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector(selector) as T
const live = () => $('[data-quiz-round]:not([hidden])')

const fetchRounds = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  fetchRounds.mockResolvedValue(new Response(null, { status: 503 }))
  vi.stubGlobal('fetch', fetchRounds)
  document.body.innerHTML = `<section data-music-quiz>
    <button data-quiz-play hidden>Play</button><div data-quiz-cover></div>
    <p data-quiz-status></p>${round(7, 2)}${round(8, 1)}</section>`
  initMusicQuiz($('[data-music-quiz]'), () => 0)
})

describe('initMusicQuiz', () => {
  it('says nothing of the answer before a choice', () => {
    expect(live().querySelector('[data-quiz-song]')).toBeNull()
    expect($('[data-quiz-cover] img')).toBeNull()
    expect($('[data-quiz-play]').hidden).toBe(false)
  })

  it('plays the round through the preview slot and stops on leaving', () => {
    $('[data-quiz-play]').click()
    expect(m.start).toHaveBeenCalledWith(7, {
      audioUrl: '/media/music/7/audio',
      duration: undefined,
    })
    document.dispatchEvent(new Event('astro:before-swap'))
    expect(m.stop).toHaveBeenCalled()
  })

  it('reveals once, marks the choices and moves to the next round', () => {
    live().querySelector<HTMLElement>('[data-quiz-choice="1"]')?.click()
    expect($('[data-quiz-status]').textContent).toContain('Not quite')
    expect(live().querySelector('[data-quiz-song]')?.textContent).toBe('Song 7')
    expect($('[data-quiz-cover] img')).not.toBeNull()
    live().querySelector<HTMLElement>('[data-quiz-choice="2"]')?.click()
    expect(live().querySelectorAll('[data-quiz-song]')).toHaveLength(1)
    const states = [
      ...live().querySelectorAll<HTMLElement>('[data-quiz-choice]'),
    ]
    expect(states.map((c) => c.dataset.state)).toEqual(['wrong', 'correct'])

    $('[data-quiz-next]').click()
    expect(live().dataset.musicId).toBe('8')
    expect($('[data-quiz-cover] img')).toBeNull()
    expect($('[data-quiz-status]').textContent).toBe('')
  })

  it('asks for new rounds and shows them while nobody has played', async () => {
    document.body.innerHTML = `<section data-music-quiz>
      <div data-quiz-rounds>${round(7, 2)}</div></section>`
    fetchRounds.mockResolvedValue(new Response(round(9, 1) + round(10, 2)))
    initMusicQuiz($('[data-music-quiz]'), () => 0)

    await vi.waitFor(() => expect(live().dataset.musicId).toBe('9'))
    expect(fetchRounds).toHaveBeenLastCalledWith(
      '/partials/pick/music?exclude=7'
    )
    expect($('[data-quiz-choice]').getAttribute('role')).toBe('button')
  })

  it('brings the drawn rounds after the last one, without cutting a play', async () => {
    document.body.innerHTML = `<section data-music-quiz>
      <div data-quiz-rounds>${round(7, 2)}${round(8, 1)}</div></section>`
    fetchRounds.mockResolvedValue(new Response(round(9, 1)))
    initMusicQuiz($('[data-music-quiz]'), () => 0)
    live().querySelector<HTMLElement>('[data-quiz-choice="1"]')?.click()
    await new Promise((resolve) => setTimeout(resolve))
    expect(live().dataset.musicId).toBe('7')

    for (const id of ['8', '9']) {
      live().querySelector<HTMLElement>('[data-quiz-choice="1"]')?.click()
      live().querySelector<HTMLElement>('[data-quiz-next]')?.click()
      expect(live().dataset.musicId).toBe(id)
    }
  })
})
